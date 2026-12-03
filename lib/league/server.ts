import "server-only";
import { now } from "../clock";
import { createAdminClient } from "../supabase/admin";
import { cappedDailyCount } from "../titles/stats";
import {
  FIRST_SEASON,
  hasActivity,
  leagueAwards,
  leagueStandings,
  previousSeason,
  seasonOf,
  seasonRange,
  type MemberStat,
  type SchoolStat,
  type Standing,
} from "./rules";

// 학교 대항전: 시즌 숫자 모으기, 지금 순위, 끝난 시즌 확정

// 시즌 동안 학교마다 회원가입한 사람들의 활동을 모은다
async function loadSchoolStats(season: string): Promise<SchoolStat[]> {
  const admin = createAdminClient();
  const { start, end } = seasonRange(season);
  const from = start.toISOString();
  const to = end.toISOString();

  const [schoolsRes, accountsRes] = await Promise.all([
    // 테스트·숨긴 학교는 대항전에서 뺀다 (관리자 학교 관리)
    admin.from("schools").select("code, name, created_by").eq("is_test", false).eq("hidden", false),
    admin.from("profile_accounts").select("profile_id"),
  ]);
  if (schoolsRes.error) throw schoolsRes.error;
  if (accountsRes.error) throw accountsRes.error;
  const accountIds = ((accountsRes.data ?? []) as { profile_id: string }[]).map((a) => a.profile_id);
  if (!accountIds.length) return [];

  const { data: people, error: peopleError } = await admin
    .from("profiles")
    .select("id, school_code, school_joined_at")
    .in("id", accountIds)
    .not("school_code", "is", null);
  if (peopleError) throw peopleError;
  const members = (people ?? []) as { id: string; school_code: string; school_joined_at: string | null }[];
  const ids = members.map((m) => m.id);
  if (!ids.length) return [];

  const [claimsRes, followsRes, sharesRes] = await Promise.all([
    admin
      .from("claims")
      .select("created_by, created_at")
      .in("created_by", ids)
      .eq("hidden", false)
      .eq("is_test", false)
      .gte("created_at", from)
      .lt("created_at", to),
    admin
      .from("claim_followers")
      .select("user_id, claim_id")
      .in("user_id", ids)
      .gte("created_at", from)
      .lt("created_at", to),
    admin
      .from("activity_events")
      .select("profile_id, ref")
      .eq("kind", "share_claim")
      .in("profile_id", ids)
      .gte("created_at", from)
      .lt("created_at", to),
  ]);
  for (const res of [claimsRes, followsRes, sharesRes]) if (res.error) throw res.error;

  const claimTimes = new Map<string, string[]>();
  for (const c of (claimsRes.data ?? []) as { created_by: string; created_at: string }[]) {
    claimTimes.set(c.created_by, [...(claimTimes.get(c.created_by) ?? []), c.created_at]);
  }

  // 궁금해요는 남의 소문에 누른 것만 센다 (내가 올린 소문은 올릴 때 자동으로 눌린다)
  const follows = (followsRes.data ?? []) as { user_id: string; claim_id: string }[];
  const followedIds = [...new Set(follows.map((f) => f.claim_id))];
  const creatorOf = new Map<string, string | null>();
  if (followedIds.length) {
    const { data, error } = await admin.from("claims").select("id, created_by").in("id", followedIds);
    if (error) throw error;
    for (const c of (data ?? []) as { id: string; created_by: string | null }[]) creatorOf.set(c.id, c.created_by);
  }
  const followCount = new Map<string, number>();
  for (const f of follows) {
    if (creatorOf.get(f.claim_id) === f.user_id) continue;
    followCount.set(f.user_id, (followCount.get(f.user_id) ?? 0) + 1);
  }

  const shareSets = new Map<string, Set<string>>();
  for (const s of (sharesRes.data ?? []) as { profile_id: string; ref: string }[]) {
    if (!shareSets.has(s.profile_id)) shareSets.set(s.profile_id, new Set());
    shareSets.get(s.profile_id)!.add(s.ref);
  }

  const bySchool = new Map<string, MemberStat[]>();
  for (const m of members) {
    const stat: MemberStat = {
      profileId: m.id,
      joinedAt: m.school_joined_at,
      claims: cappedDailyCount(claimTimes.get(m.id) ?? []),
      follows: followCount.get(m.id) ?? 0,
      shares: shareSets.get(m.id)?.size ?? 0,
    };
    bySchool.set(m.school_code, [...(bySchool.get(m.school_code) ?? []), stat]);
  }

  return ((schoolsRes.data ?? []) as { code: string; name: string; created_by: string | null }[]).map((s) => ({
    code: s.code,
    name: s.name,
    createdBy: s.created_by,
    members: bySchool.get(s.code) ?? [],
  }));
}

export type LeagueView = {
  season: string;
  endsAt: string;
  standings: Standing[];
  mySchool: string | null;
  last: { season: string; winnerName: string | null; winnerCode: string | null } | null;
};

const SHOW = 30;

// 이번 시즌 전체 순위 (관리자 학교 관리에서 등수를 보여줄 때)
export async function currentStandings(): Promise<Standing[]> {
  return leagueStandings(await loadSchoolStats(seasonOf(now())));
}

export async function getLeague(profileId: string): Promise<LeagueView> {
  const admin = createAdminClient();
  const season = seasonOf(now());
  const [stats, meRes, lastRes] = await Promise.all([
    loadSchoolStats(season),
    admin.from("profiles").select("school_code").eq("id", profileId).single(),
    admin.from("league_seasons").select("season, winner_code, standings").order("season", { ascending: false }).limit(1),
  ]);
  if (meRes.error) throw meRes.error;
  if (lastRes.error) throw lastRes.error;

  const standings = leagueStandings(stats);
  const mySchool = (meRes.data as { school_code: string | null }).school_code;
  const shown = standings.slice(0, SHOW);
  const mine = standings.find((s) => s.code === mySchool);
  if (mine && !shown.includes(mine)) shown.push(mine);

  const lastRow = (lastRes.data ?? [])[0] as { season: string; winner_code: string | null; standings: Standing[] } | undefined;
  const lastWinner = lastRow?.standings.find((s) => s.code === lastRow.winner_code);

  return {
    season,
    endsAt: seasonRange(season).end.toISOString(),
    standings: shown,
    mySchool,
    last: lastRow ? { season: lastRow.season, winnerName: lastWinner?.name ?? null, winnerCode: lastRow.winner_code } : null,
  };
}

// 끝난 시즌을 확정하고 우승 학교 칭호를 준다. 이미 확정한 시즌은 건너뛴다. (매일 도는 작업에서 부른다)
export async function settleFinishedSeason(): Promise<{ season: string; winner: string | null } | null> {
  const admin = createAdminClient();
  const season = previousSeason(seasonOf(now()));
  if (season < FIRST_SEASON) return null;
  const { data: done, error: doneError } = await admin.from("league_seasons").select("season").eq("season", season).maybeSingle();
  if (doneError) throw doneError;
  if (done) return null;

  const stats = await loadSchoolStats(season);
  const standings = leagueStandings(stats);
  const top = standings[0];
  const winner = hasActivity(top) ? stats.find((s) => s.code === top.code) : undefined;

  if (winner) {
    const awards = leagueAwards(winner, seasonRange(season).end);
    const rows = [
      ...awards.begins.map((profile_id) => ({ profile_id, title_id: "legend-begins" })),
      ...awards.lead.map((profile_id) => ({ profile_id, title_id: "legend-lead" })),
      ...awards.member.map((profile_id) => ({ profile_id, title_id: "legend-member" })),
    ];
    if (rows.length) {
      // 알림은 앱을 켤 때 뜬다 (seen_at 비워 둠)
      const { error } = await admin.from("user_titles").upsert(rows, { onConflict: "profile_id,title_id", ignoreDuplicates: true });
      if (error) throw error;
    }
  }

  const { error } = await admin.from("league_seasons").insert({
    season,
    winner_code: winner?.code ?? null,
    standings,
  });
  // 동시에 두 번 돌아서 이미 들어갔으면 괜찮다
  if (error && error.code !== "23505") throw error;
  return { season, winner: winner?.code ?? null };
}
