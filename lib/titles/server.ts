import "server-only";
import { now } from "../clock";
import { createAdminClient } from "../supabase/admin";
import { createUserClient } from "../supabase/server";
import { evaluateTitles, TITLE_BY_ID, TITLES, type TitleStats } from "./catalog";
import {
  cappedDailyCount,
  isFriday13,
  isMidnight,
  isOwlHour,
  JUDGED_STAGES,
  kstDate,
  kstParts,
  kstWeekKey,
  longestStreak,
  OFFICIAL_STAGES,
  seasonCount,
} from "./stats";
import { toPublic, type PublicTitle } from "./public";
import { myGlobalRank } from "./ranking";
import { ADMIN_TITLE_IDS } from "../admin-roles";
import { countSameDirection } from "../judgment";
import { judgmentStatsRows } from "../judgment-server";
import type { TitleTier } from "./tiers";

export class TitleError extends Error {
  constructor(readonly code: "unauthorized" | "not_owned" | "bad_request") {
    super(code);
  }
}

export { toPublic, type PublicTitle } from "./public";

// 요청을 보낸 기기가 연결된 프로필
export async function getCurrentProfileId(): Promise<string> {
  const { data: auth } = await (await createUserClient()).auth.getUser();
  if (!auth.user) throw new TitleError("unauthorized");
  const { data, error } = await createAdminClient()
    .from("profile_devices")
    .select("profile_id")
    .eq("auth_user_id", auth.user.id)
    .single();
  if (error) throw new TitleError("unauthorized");
  return data.profile_id as string;
}

// ───────── 활동 기록 ─────────

// 화면에서 보낼 수 있는 기록 종류
export const CLIENT_ACTIVITIES = [
  "share_claim",
  "copy_link",
  "share_invite",
  "logo_tap",
  "not_found",
  "unfollow",
  "hint_tap",
  "claim_view",
  "midnight",
] as const;
export type ClientActivity = (typeof CLIENT_ACTIVITIES)[number];

async function insertEvent(profileId: string, kind: string, ref = "") {
  const { error } = await createAdminClient()
    .from("activity_events")
    .upsert({ profile_id: profileId, kind, ref }, { onConflict: "profile_id,kind,ref", ignoreDuplicates: true });
  if (error) throw error;
}

// 화면에서 온 기록. 시간 조건(새벽, 자정)은 서버 시각으로 확인한다.
export async function logClientActivity(profileId: string, kind: ClientActivity, ref: string): Promise<void> {
  const at = now();
  switch (kind) {
    case "claim_view":
      if (isOwlHour(at)) await insertEvent(profileId, "owl");
      return;
    case "midnight":
      if (isMidnight(at)) await insertEvent(profileId, "midnight");
      return;
    case "unfollow":
      // 같은 소문을 여러 번 눌렀다 취소해도 센다
      await insertEvent(profileId, "unfollow", `${ref.slice(0, 40)}:${at.getTime()}`);
      return;
    case "copy_link":
      await insertEvent(profileId, "copy_link");
      return;
    case "share_claim":
    case "hint_tap":
      await insertEvent(profileId, kind, ref.slice(0, 80));
      return;
    default:
      await insertEvent(profileId, kind);
  }
}

// 서버에서 남기는 기록 (판정 결과 알림 등)
export async function logServerActivity(profileIds: string[], kind: string, ref: string): Promise<void> {
  if (profileIds.length === 0) return;
  const { error } = await createAdminClient()
    .from("activity_events")
    .upsert(
      profileIds.map((profile_id) => ({ profile_id, kind, ref })),
      { onConflict: "profile_id,kind,ref", ignoreDuplicates: true },
    );
  if (error) throw error;
}

// ───────── 숫자 모으기 ─────────

type ClaimRow = { id: string; created_at: string; created_by: string | null; stage: string; hidden: boolean; is_test: boolean };

async function gatherStats(profileId: string): Promise<TitleStats> {
  const admin = createAdminClient();
  const at = now();

  const [profileRes, accountRes, myClaimsRes, myFollowsRes, eventsRes, pushRes, schoolsRes, invitedRes, disputesRes] =
    await Promise.all([
      admin.from("profiles").select("nickname, school_code, created_at, profile_public").eq("id", profileId).single(),
      admin.from("profile_accounts").select("profile_id").eq("profile_id", profileId).maybeSingle(),
      admin.from("claims").select("id, created_at, created_by, stage, hidden, is_test").eq("created_by", profileId),
      admin.from("claim_followers").select("claim_id, created_at").eq("user_id", profileId),
      admin.from("activity_events").select("kind, ref").eq("profile_id", profileId),
      admin.from("push_subscriptions").select("id").eq("user_id", profileId).limit(1),
      admin.from("schools").select("code").eq("created_by", profileId),
      admin.from("profiles").select("id", { count: "exact", head: true }).eq("invited_by", profileId).not("school_code", "is", null),
      admin.from("disputes").select("id", { count: "exact", head: true }).eq("user_id", profileId).eq("status", "accepted"),
    ]);
  for (const res of [profileRes, accountRes, myClaimsRes, myFollowsRes, eventsRes, pushRes, schoolsRes, invitedRes, disputesRes]) {
    if (res.error) throw res.error;
  }

  const profile = profileRes.data as { nickname: string | null; school_code: string | null; created_at: string; profile_public: boolean };
  const myClaims = (myClaimsRes.data ?? []) as ClaimRow[];
  const counted = myClaims.filter((c) => !c.hidden && !c.is_test);
  const myClaimIds = myClaims.map((c) => c.id);
  const events = (eventsRes.data ?? []) as { kind: string; ref: string }[];
  const has = (kind: string) => events.some((e) => e.kind === kind);
  const refs = (kind: string) => events.filter((e) => e.kind === kind).map((e) => e.ref);

  // 남의 소문에 누른 궁금해요
  const followedIds = ((myFollowsRes.data ?? []) as { claim_id: string }[]).map((f) => f.claim_id);
  const followedClaims: ClaimRow[] = [];
  if (followedIds.length) {
    const { data, error } = await admin
      .from("claims")
      .select("id, created_at, created_by, stage, hidden, is_test")
      .in("id", followedIds);
    if (error) throw error;
    followedClaims.push(...((data ?? []) as ClaimRow[]));
  }
  const othersFollowed = followedClaims.filter((c) => c.created_by !== profileId);

  // 내가 첫 번째로 궁금해요를 눌렀는지 (올린 사람은 빼고)
  let firstFollows = 0;
  let firstFollowsSchool = 0;
  if (othersFollowed.length) {
    const ids = othersFollowed.map((c) => c.id);
    const { data, error } = await admin
      .from("claim_followers")
      .select("claim_id, user_id, created_at")
      .in("claim_id", ids)
      .order("created_at", { ascending: true });
    if (error) throw error;
    const creatorOf = new Map(othersFollowed.map((c) => [c.id, c.created_by]));
    const first = new Map<string, string>();
    for (const row of (data ?? []) as { claim_id: string; user_id: string }[]) {
      if (first.has(row.claim_id) || row.user_id === creatorOf.get(row.claim_id)) continue;
      first.set(row.claim_id, row.user_id);
    }
    const mineFirst = ids.filter((id) => first.get(id) === profileId);
    firstFollows = mineFirst.length;

    if (profile.school_code && mineFirst.length) {
      const creators = [...new Set(mineFirst.map((id) => creatorOf.get(id)).filter((v): v is string => !!v))];
      const { data: schoolRows, error: schoolError } = await admin
        .from("profiles")
        .select("id, school_code")
        .in("id", creators);
      if (schoolError) throw schoolError;
      const sameSchool = new Set(
        ((schoolRows ?? []) as { id: string; school_code: string | null }[])
          .filter((p) => p.school_code === profile.school_code)
          .map((p) => p.id),
      );
      firstFollowsSchool = mineFirst.filter((id) => sameSchool.has(creatorOf.get(id) ?? "")).length;
    }
  }

  // 내 소문이 받은 궁금해요 (나 빼고)
  let receivedTotal = 0;
  let receivedMax = 0;
  let otherSchools = 0;
  if (myClaimIds.length) {
    const { data, error } = await admin
      .from("claim_followers")
      .select("claim_id, user_id")
      .in("claim_id", myClaimIds)
      .neq("user_id", profileId);
    if (error) throw error;
    const rows = (data ?? []) as { claim_id: string; user_id: string }[];
    receivedTotal = rows.length;
    const perClaim = new Map<string, number>();
    for (const r of rows) perClaim.set(r.claim_id, (perClaim.get(r.claim_id) ?? 0) + 1);
    receivedMax = Math.max(0, ...perClaim.values());

    const followerIds = [...new Set(rows.map((r) => r.user_id))];
    if (followerIds.length) {
      const { data: schoolRows, error: schoolError } = await admin
        .from("profiles")
        .select("school_code")
        .in("id", followerIds)
        .not("school_code", "is", null);
      if (schoolError) throw schoolError;
      otherSchools = new Set(
        ((schoolRows ?? []) as { school_code: string }[])
          .map((p) => p.school_code)
          .filter((code) => code !== profile.school_code),
      ).size;
    }
  }

  // 내가 만든 학교에 들어온 사람
  let schoolMembers = 0;
  const myCodes = ((schoolsRes.data ?? []) as { code: string }[]).map((s) => s.code);
  if (myCodes.length) {
    const { count, error } = await admin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .in("school_code", myCodes)
      .neq("id", profileId);
    if (error) throw error;
    schoolMembers = count ?? 0;
  }

  // 우리 학교 이번 주 TOP 5 (지금 계산하고, 1위면 그 주를 기록해 둔다)
  let schoolTop5 = has("school_top5");
  const top1Weeks = new Set(refs("school_top1"));
  if (profile.school_code && myClaimIds.length) {
    const top = await schoolTopWeek(profile.school_code, at);
    const mine = new Set(myClaimIds);
    if (top.some((id) => mine.has(id))) {
      schoolTop5 = true;
      await insertEvent(profileId, "school_top5");
    }
    if (top[0] && mine.has(top[0])) {
      const week = kstWeekKey(at);
      top1Weeks.add(week);
      await insertEvent(profileId, "school_top1", week);
    }
  }

  // 오늘 접속 기록
  const today = kstDate(at);
  await insertEvent(profileId, "visit", today);
  const visits = [...new Set([...refs("visit"), today])];

  const sharedClaims = new Set(refs("share_claim")).size;

  // 전체 랭킹 최고 등수 (한 번 찍으면 뺏겨도 칭호는 남게 기록해 둔다)
  const rankMarks = { top1: has("rank_top1"), top3: has("rank_top3"), top10: has("rank_top10") };
  if (profile.profile_public && counted.length) {
    const rank = await myGlobalRank(profileId);
    if (rank !== null) {
      for (const [kind, limit] of [["rank_top10", 10], ["rank_top3", 3], ["rank_top1", 1]] as const) {
        if (rank <= limit) {
          await insertEvent(profileId, kind);
          rankMarks[kind.replace("rank_", "") as "top1" | "top3" | "top10"] = true;
        }
      }
    }
  }
  const bestRank = rankMarks.top1 ? 1 : rankMarks.top3 ? 3 : rankMarks.top10 ? 10 : null;

  // 내 판단 (표가 아직 없으면 0으로 센다: 0017 마이그레이션 전에도 칭호 확인이 멈추지 않게)
  const judgmentRows = await judgmentStatsRows(profileId).catch((error) => {
    console.error("판단 기록을 못 읽음", error);
    return [];
  });

  const createdTimes = counted.map((c) => c.created_at);
  return {
    hasAccount: accountRes.data !== null,
    nicknameSet: !!profile.nickname,
    inSchool: !!profile.school_code,
    createdSchool: myCodes.length > 0,
    profilePublicEver: profile.profile_public || has("profile_public"),
    pushOnEver: (pushRes.data ?? []).length > 0 || has("push_on"),
    equippedEver: has("title_equipped"),
    inviteShared: has("share_invite"),
    logoTap: has("logo_tap"),
    notFound: has("not_found"),
    midnight: has("midnight"),
    owl: has("owl"),
    hintTap: has("hint_tap"),
    friday13: visits.some(isFriday13),
    unfollows: refs("unfollow").length,
    claims: cappedDailyCount(createdTimes),
    aprilFool: createdTimes.some((t) => {
      const p = kstParts(t);
      return p.month === 4 && p.day === 1;
    }),
    newYear: createdTimes.some((t) => {
      const p = kstParts(t);
      return p.month === 1 && p.day === 1;
    }),
    seasons: seasonCount(createdTimes),
    officialOnMine: counted.some((c) => OFFICIAL_STAGES.has(c.stage)),
    follows: othersFollowed.length,
    judgedFollowed: followedClaims.filter((c) => JUDGED_STAGES.has(c.stage)).length,
    firstFollows,
    firstFollowsSchool,
    receivedTotal,
    receivedMax,
    otherSchools,
    shares: sharedClaims + (has("copy_link") ? 1 : 0),
    resultPushes: refs("result_push").length,
    maxStreak: longestStreak(visits),
    visitDays: visits.length,
    daysSinceJoin: Math.floor((at.getTime() - new Date(profile.created_at).getTime()) / 86_400_000),
    invited: invitedRes.count ?? 0,
    schoolMembers,
    schoolTop5,
    schoolTop1Weeks: top1Weeks.size,
    acceptedDisputes: disputesRes.count ?? 0,
    gamePlayed: new Set(refs("game_play")).size,
    gameReach: new Set(refs("game_reach")).size,
    spotClears: new Set(refs("spot_clear")).size,
    judgments: judgmentRows.length,
    judgedSame: countSameDirection(judgmentRows),
    bestRank,
  };
}

// 우리 학교 이번 주 TOP 5 소문 id (0011 school_top_week와 같은 기준)
async function schoolTopWeek(schoolCode: string, at: Date): Promise<string[]> {
  const admin = createAdminClient();
  const { data: students, error } = await admin.from("profiles").select("id").eq("school_code", schoolCode);
  if (error) throw error;
  const ids = ((students ?? []) as { id: string }[]).map((s) => s.id);
  if (!ids.length) return [];
  const since = new Date(at.getTime() - 7 * 86_400_000).toISOString();
  const { data: follows, error: followError } = await admin
    .from("claim_followers")
    .select("claim_id")
    .in("user_id", ids)
    .gte("created_at", since);
  if (followError) throw followError;
  const counts = new Map<string, number>();
  for (const f of (follows ?? []) as { claim_id: string }[]) counts.set(f.claim_id, (counts.get(f.claim_id) ?? 0) + 1);
  if (!counts.size) return [];
  const { data: claims, error: claimError } = await admin
    .from("claims")
    .select("id, created_at")
    .in("id", [...counts.keys()])
    .eq("hidden", false);
  if (claimError) throw claimError;
  return ((claims ?? []) as { id: string; created_at: string }[])
    .sort((a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0) || b.created_at.localeCompare(a.created_at))
    .slice(0, 5)
    .map((c) => c.id);
}

// ───────── 칭호 주기 ─────────

async function ownedTitles(profileId: string): Promise<Map<string, string>> {
  const { data, error } = await createAdminClient()
    .from("user_titles")
    .select("title_id, earned_at")
    .eq("profile_id", profileId);
  if (error) throw error;
  return new Map(((data ?? []) as { title_id: string; earned_at: string }[]).map((r) => [r.title_id, r.earned_at]));
}

async function revokedTitles(profileId: string): Promise<Set<string>> {
  const { data, error } = await createAdminClient()
    .from("title_revocations")
    .select("title_id")
    .eq("profile_id", profileId);
  if (error) throw error;
  return new Set(((data ?? []) as { title_id: string }[]).map((r) => r.title_id));
}

// 조건을 다시 계산해서 새로 딴 칭호를 저장하고 돌려준다 (알림 띄우기용)
export async function checkTitles(profileId: string): Promise<PublicTitle[]> {
  const [owned, stats, revoked] = await Promise.all([ownedTitles(profileId), gatherStats(profileId), revokedTitles(profileId)]);
  const next = evaluateTitles(stats, owned.keys());
  // 관리자가 빼앗은 칭호는 조건을 채워도 다시 주지 않는다
  const fresh = [...next].filter((id) => !owned.has(id) && !revoked.has(id));
  if (fresh.length) {
    const seenAt = new Date().toISOString();
    const { error } = await createAdminClient()
      .from("user_titles")
      .upsert(
        fresh.map((title_id) => ({ profile_id: profileId, title_id, seen_at: seenAt })),
        { onConflict: "profile_id,title_id", ignoreDuplicates: true },
      );
    if (error) throw error;
  }
  // 관리자가 준 칭호처럼 아직 알림을 안 띄운 칭호도 같이 보낸다
  const unseen = await takeUnseenTitles(profileId);
  return [...fresh.map((id) => toPublic(TITLE_BY_ID.get(id)!)), ...unseen.filter((t) => !fresh.includes(t.id))];
}

// 아직 알림을 안 띄운 칭호를 꺼내고 "봄"으로 바꾼다 (가벼운 확인용)
export async function takeUnseenTitles(profileId: string): Promise<PublicTitle[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("user_titles")
    .select("title_id")
    .eq("profile_id", profileId)
    .is("seen_at", null);
  if (error) throw error;
  const ids = ((data ?? []) as { title_id: string }[]).map((r) => r.title_id);
  if (!ids.length) return [];
  const { error: markError } = await admin
    .from("user_titles")
    .update({ seen_at: new Date().toISOString() })
    .eq("profile_id", profileId)
    .in("title_id", ids);
  if (markError) throw markError;
  return ids.flatMap((id) => {
    const title = TITLE_BY_ID.get(id);
    return title ? [toPublic(title)] : [];
  });
}

// ───────── 칭호 도감 ─────────

export type CodexEntry = {
  id: string;
  tier: TitleTier;
  owned: boolean;
  earnedAt: string | null;
  // 숨겨진 칭호는 이름·조건이 null
  name: string | null;
  condition: string | null;
  hidden: boolean;
  hint: string | null;
  progress: [number, number] | null;
};

export type Codex = { entries: CodexEntry[]; equipped: string | null; total: number; ownedCount: number };

export async function getCodex(profileId: string): Promise<Codex> {
  const admin = createAdminClient();
  const [owned, profileRes] = await Promise.all([
    ownedTitles(profileId),
    admin.from("profiles").select("title_main").eq("id", profileId).single(),
  ]);
  if (profileRes.error) throw profileRes.error;
  // 진행도 막대는 숫자가 필요하다. 도감을 열 때 한 번 계산한다.
  const stats = await gatherStats(profileId);
  const ownedSet = new Set(owned.keys());

  // 관리자 칭호는 도감에 넣지 않는다
  const listed = TITLES.filter((title) => title.tier !== "admin");
  const entries: CodexEntry[] = listed.map((title) => {
    const isOwned = owned.has(title.id);
    const secret = !isOwned && (title.hidden || title.tier === "diamond" || title.id === "last-chapter");
    // 마스터 칭호는 이름은 보여주고 설명만 가린다 (마지막 장은 이름까지 가림)
    const conditionSecret = secret || (!isOwned && title.tier === "special");
    return {
      id: title.id,
      tier: title.tier,
      owned: isOwned,
      earnedAt: owned.get(title.id) ?? null,
      name: secret ? null : title.name,
      condition: conditionSecret ? null : title.condition,
      hidden: secret,
      hint: secret && title.hidden ? (title.hint ?? null) : null,
      progress: !isOwned && !conditionSecret && title.progress ? title.progress(stats, ownedSet) : null,
    };
  });

  return {
    entries,
    equipped: (profileRes.data as { title_main: string | null }).title_main,
    total: listed.length,
    ownedCount: listed.filter((title) => owned.has(title.id)).length,
  };
}

// ───────── 대표 칭호, 프로필 공개 ─────────

export async function getEquipped(profileId: string): Promise<PublicTitle | null> {
  const { data, error } = await createAdminClient()
    .from("profiles")
    .select("title_main")
    .eq("id", profileId)
    .single();
  if (error) throw error;
  const id = (data as { title_main: string | null }).title_main;
  const title = id ? TITLE_BY_ID.get(id) : undefined;
  return title ? toPublic(title) : null;
}

// 가진 관리자 칭호 중 가장 높은 것 (머리글에 대표 칭호와 같이 보여준다)
export async function getAdminTitle(profileId: string): Promise<PublicTitle | null> {
  const owned = await ownedTitles(profileId);
  const id = ADMIN_TITLE_IDS.find((titleId) => owned.has(titleId));
  const title = id ? TITLE_BY_ID.get(id) : undefined;
  return title ? toPublic(title) : null;
}

export async function equipTitle(profileId: string, titleId: string | null): Promise<void> {
  if (titleId !== null) {
    if (!TITLE_BY_ID.has(titleId)) throw new TitleError("bad_request");
    const owned = await ownedTitles(profileId);
    if (!owned.has(titleId)) throw new TitleError("not_owned");
  }
  const { error } = await createAdminClient().from("profiles").update({ title_main: titleId }).eq("id", profileId);
  if (error) throw error;
  if (titleId !== null) await insertEvent(profileId, "title_equipped");
}

export async function getProfilePublic(profileId: string): Promise<boolean> {
  const { data, error } = await createAdminClient()
    .from("profiles")
    .select("profile_public")
    .eq("id", profileId)
    .single();
  if (error) throw error;
  return (data as { profile_public: boolean }).profile_public;
}

export async function setProfilePublic(profileId: string, value: boolean): Promise<void> {
  const { error } = await createAdminClient().from("profiles").update({ profile_public: value }).eq("id", profileId);
  if (error) throw error;
  if (value) await insertEvent(profileId, "profile_public");
}

// 로그인할 때 이 기기 프로필의 칭호·활동 기록을 계정 프로필로 옮긴다
export async function moveTitleRecords(fromProfileId: string, toProfileId: string): Promise<void> {
  if (fromProfileId === toProfileId) return;
  const admin = createAdminClient();
  const [titles, events] = await Promise.all([
    admin.from("user_titles").select("title_id, earned_at, granted_by, seen_at").eq("profile_id", fromProfileId),
    admin.from("activity_events").select("kind, ref, created_at").eq("profile_id", fromProfileId),
  ]);
  if (titles.error) throw titles.error;
  if (events.error) throw events.error;
  if (titles.data?.length) {
    const { error } = await admin.from("user_titles").upsert(
      titles.data.map((t) => ({ ...t, profile_id: toProfileId })),
      { onConflict: "profile_id,title_id", ignoreDuplicates: true },
    );
    if (error) throw error;
  }
  if (events.data?.length) {
    const { error } = await admin.from("activity_events").upsert(
      events.data.map((e) => ({ ...e, profile_id: toProfileId })),
      { onConflict: "profile_id,kind,ref", ignoreDuplicates: true },
    );
    if (error) throw error;
  }
}
