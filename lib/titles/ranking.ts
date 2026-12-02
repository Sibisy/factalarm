import "server-only";
import { createAdminClient } from "../supabase/admin";
import { TITLE_BY_ID } from "./catalog";
import { ANONYMOUS_NAME, assignRanks } from "./ranking-rules";
import { toPublic, type PublicTitle } from "./public";
import { cappedDailyCount } from "./stats";

// 랭킹: 프로필을 공개한 사람만, 올린 소문 수(숨김·테스트 빼고, 하루 5개까지)로 줄 세운다.
// 어떤 소문을 올렸는지는 보내지 않는다. 숫자와 이름, 대표 칭호만.

type Ranked = { profileId: string; name: string; titleId: string | null; schoolCode: string | null; count: number; rank: number };

export async function computeRanking(): Promise<Ranked[]> {
  const admin = createAdminClient();
  const { data: people, error } = await admin
    .from("profiles")
    .select("id, nickname, title_main, school_code")
    .eq("profile_public", true);
  if (error) throw error;
  const list = (people ?? []) as { id: string; nickname: string | null; title_main: string | null; school_code: string | null }[];
  if (!list.length) return [];

  const { data: claims, error: claimError } = await admin
    .from("claims")
    .select("created_by, created_at")
    .in("created_by", list.map((p) => p.id))
    .eq("hidden", false)
    .eq("is_test", false);
  if (claimError) throw claimError;
  const times = new Map<string, string[]>();
  for (const c of (claims ?? []) as { created_by: string; created_at: string }[]) {
    times.set(c.created_by, [...(times.get(c.created_by) ?? []), c.created_at]);
  }

  return assignRanks(
    list.map((p) => ({
      profileId: p.id,
      name: p.nickname || ANONYMOUS_NAME,
      titleId: p.title_main,
      schoolCode: p.school_code,
      count: cappedDailyCount(times.get(p.id) ?? []),
    })),
  );
}

export type RankRow = { rank: number; name: string; title: PublicTitle | null; count: number; isMe: boolean };
export type Ranking = {
  scope: "all" | "school";
  rows: RankRow[];
  me: { public: boolean; rank: number | null; count: number; inSchool: boolean };
};

const TOP = 50;

export async function getRanking(profileId: string, scope: "all" | "school"): Promise<Ranking> {
  const admin = createAdminClient();
  const [all, profileRes] = await Promise.all([
    computeRanking(),
    admin.from("profiles").select("profile_public, school_code").eq("id", profileId).single(),
  ]);
  if (profileRes.error) throw profileRes.error;
  const me = profileRes.data as { profile_public: boolean; school_code: string | null };

  const pool =
    scope === "school"
      ? me.school_code
        ? assignRanks(all.filter((r) => r.schoolCode === me.school_code))
        : []
      : all;
  const toRow = (r: Ranked): RankRow => {
    const title = r.titleId ? TITLE_BY_ID.get(r.titleId) : undefined;
    return { rank: r.rank, name: r.name, title: title ? toPublic(title) : null, count: r.count, isMe: r.profileId === profileId };
  };
  const mine = pool.find((r) => r.profileId === profileId);
  return {
    scope,
    rows: pool.slice(0, TOP).map(toRow),
    me: { public: me.profile_public, rank: mine?.rank ?? null, count: mine?.count ?? 0, inSchool: !!me.school_code },
  };
}

// 전체 랭킹에서 내 등수 (칭호 계산용). 공개하지 않았거나 0개면 null
export async function myGlobalRank(profileId: string): Promise<number | null> {
  const all = await computeRanking();
  return all.find((r) => r.profileId === profileId)?.rank ?? null;
}
