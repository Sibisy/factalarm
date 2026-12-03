import "server-only";
import type { AdminUser } from "../admin-server";
import { createAdminClient } from "../supabase/admin";
import { TITLE_BY_ID, TITLES } from "./catalog";
import type { TitleTier } from "./tiers";

// 관리자 칭호 관리 (최고 관리자만). 관리자는 숨은 칭호도 모두 본다.

export const FIRST_STEP_LIMIT = 10;
export const RESERVE_ADMIN_DISPUTES = 20;

export type AdminTitle = {
  id: string;
  name: string;
  tier: TitleTier;
  condition: string;
  hidden: boolean;
  manual: boolean;
  league: boolean;
  holders: number;
};

export async function listAdminTitles(): Promise<AdminTitle[]> {
  const { data, error } = await createAdminClient().from("user_titles").select("title_id");
  if (error) throw error;
  const counts = new Map<string, number>();
  for (const { title_id } of (data ?? []) as { title_id: string }[]) counts.set(title_id, (counts.get(title_id) ?? 0) + 1);
  return TITLES.map((t) => ({
    id: t.id,
    name: t.name,
    tier: t.tier,
    condition: t.condition,
    hidden: !!t.hidden,
    manual: !!t.manual,
    league: !!t.league,
    holders: counts.get(t.id) ?? 0,
  }));
}

export type TitleHolderRow = {
  profileId: string;
  username: string;
  nickname: string | null;
  schoolCode: string | null;
  has: boolean;
  earnedAt: string | null;
  granted: boolean;
  revoked: boolean;
  acceptedDisputes: number;
};

type Member = { profileId: string; username: string; nickname: string | null; schoolCode: string | null };

async function listAccounts(): Promise<Member[]> {
  const { data, error } = await createAdminClient()
    .from("profile_accounts")
    .select("username, created_at, profile:profiles(id, nickname, school_code)")
    .order("created_at", { ascending: false })
    .limit(1000);
  if (error) throw error;
  return ((data ?? []) as unknown as { username: string; profile: { id: string; nickname: string | null; school_code: string | null } }[]).map(
    (r) => ({ profileId: r.profile.id, username: r.username, nickname: r.profile.nickname, schoolCode: r.profile.school_code }),
  );
}

async function acceptedDisputeCounts(profileIds: string[]): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  if (!profileIds.length) return counts;
  const { data, error } = await createAdminClient()
    .from("disputes")
    .select("user_id")
    .eq("status", "accepted")
    .in("user_id", profileIds);
  if (error) throw error;
  for (const { user_id } of (data ?? []) as { user_id: string }[]) counts.set(user_id, (counts.get(user_id) ?? 0) + 1);
  return counts;
}

// 칭호 하나에 대해 가입한 사람 전부와 그 칭호를 가졌는지
export async function listTitleHolders(titleId: string): Promise<TitleHolderRow[]> {
  const admin = createAdminClient();
  const [members, owned, revoked] = await Promise.all([
    listAccounts(),
    admin.from("user_titles").select("profile_id, earned_at, granted_by").eq("title_id", titleId),
    admin.from("title_revocations").select("profile_id").eq("title_id", titleId),
  ]);
  if (owned.error) throw owned.error;
  if (revoked.error) throw revoked.error;
  const ownMap = new Map(
    ((owned.data ?? []) as { profile_id: string; earned_at: string; granted_by: string | null }[]).map((r) => [r.profile_id, r]),
  );
  const revokedSet = new Set(((revoked.data ?? []) as { profile_id: string }[]).map((r) => r.profile_id));
  const disputes = titleId === "reserve-admin" ? await acceptedDisputeCounts(members.map((m) => m.profileId)) : new Map();
  return members.map((m) => {
    const own = ownMap.get(m.profileId);
    return {
      ...m,
      has: !!own,
      earnedAt: own?.earned_at ?? null,
      granted: !!own?.granted_by,
      revoked: revokedSet.has(m.profileId),
      acceptedDisputes: disputes.get(m.profileId) ?? 0,
    };
  });
}

export type MemberTitleRow = { id: string; name: string; tier: TitleTier; has: boolean; earnedAt: string | null; revoked: boolean };

// 사람 한 명의 칭호 (모든 칭호 + 가졌는지)
export async function listMemberTitles(profileId: string): Promise<MemberTitleRow[]> {
  const admin = createAdminClient();
  const [owned, revoked] = await Promise.all([
    admin.from("user_titles").select("title_id, earned_at").eq("profile_id", profileId),
    admin.from("title_revocations").select("title_id").eq("profile_id", profileId),
  ]);
  if (owned.error) throw owned.error;
  if (revoked.error) throw revoked.error;
  const ownMap = new Map(((owned.data ?? []) as { title_id: string; earned_at: string }[]).map((r) => [r.title_id, r.earned_at]));
  const revokedSet = new Set(((revoked.data ?? []) as { title_id: string }[]).map((r) => r.title_id));
  return TITLES.map((t) => ({
    id: t.id,
    name: t.name,
    tier: t.tier,
    has: ownMap.has(t.id),
    earnedAt: ownMap.get(t.id) ?? null,
    revoked: revokedSet.has(t.id),
  }));
}

export type GrantResult = { done: number; skipped: { profileId: string; reason: string }[] };

// 칭호 주기 (여러 사람에게 한 칭호)
export async function grantTitle(user: AdminUser, titleId: string, profileIds: string[]): Promise<GrantResult> {
  const title = TITLE_BY_ID.get(titleId);
  if (!title) throw new Error("bad_title");
  const admin = createAdminClient();
  const skipped: GrantResult["skipped"] = [];
  let targets = [...new Set(profileIds)];

  const { data: already, error: alreadyError } = await admin
    .from("user_titles")
    .select("profile_id")
    .eq("title_id", titleId)
    .in("profile_id", targets);
  if (alreadyError) throw alreadyError;
  const has = new Set(((already ?? []) as { profile_id: string }[]).map((r) => r.profile_id));
  targets = targets.filter((id) => !has.has(id));

  if (titleId === "reserve-admin") {
    const counts = await acceptedDisputeCounts(targets);
    for (const id of targets) {
      if ((counts.get(id) ?? 0) < RESERVE_ADMIN_DISPUTES) skipped.push({ profileId: id, reason: `이의 제기가 ${RESERVE_ADMIN_DISPUTES}번 이상 받아들여져야 해요` });
    }
    targets = targets.filter((id) => (counts.get(id) ?? 0) >= RESERVE_ADMIN_DISPUTES);
  }

  if (titleId === "first-step") {
    const { count, error } = await admin
      .from("user_titles")
      .select("profile_id", { count: "exact", head: true })
      .eq("title_id", "first-step");
    if (error) throw error;
    const room = Math.max(0, FIRST_STEP_LIMIT - (count ?? 0));
    for (const id of targets.slice(room)) skipped.push({ profileId: id, reason: `첫발자국은 ${FIRST_STEP_LIMIT}명까지만 줄 수 있어요` });
    targets = targets.slice(0, room);
  }

  if (targets.length) {
    const { error } = await admin.from("user_titles").upsert(
      targets.map((profile_id) => ({ profile_id, title_id: titleId, granted_by: user.id })),
      { onConflict: "profile_id,title_id", ignoreDuplicates: true },
    );
    if (error) throw error;
    const { error: clearError } = await admin
      .from("title_revocations")
      .delete()
      .eq("title_id", titleId)
      .in("profile_id", targets);
    if (clearError) throw clearError;
  }
  return { done: targets.length, skipped };
}

// 초기화할 때 같이 지우는 활동 기록 (lib/titles/server.ts의 activity_events kind).
// 버튼 한 번으로 채우는 일회성 조건만 넣는다. 소문·궁금해요·접속일처럼 실제 데이터로 세는 칭호는
// 데이터를 지울 수 없어서 초기화해도 다음 확인 때 바로 다시 받는다.
const RESET_EVENTS: Record<string, string[]> = {
  fidget: ["logo_tap"],
  "hidden-picture": ["hint_tap"],
  lost: ["not_found"],
  cinderella: ["midnight"],
  owl: ["owl"],
  invitation: ["share_invite"],
  fickle: ["unfollow"],
  start: ["title_equipped"],
  trainee: ["game_play"],
  "keen-eye": ["game_reach"],
  detective: ["game_reach"],
  magnifier: ["spot_clear"],
};

// 칭호 빼앗기 (여러 사람에게서 한 칭호). 자동 칭호는 다시 자동으로 받지 않게 기록한다.
// reset이면 빼기만 하고 빼앗은 기록도 지워서, 조건을 채우면 다시 받을 수 있다 (시험용 초기화).
export async function revokeTitle(
  user: AdminUser,
  titleId: string,
  profileIds: string[],
  mode: "revoke" | "reset" = "revoke",
): Promise<GrantResult> {
  const title = TITLE_BY_ID.get(titleId);
  if (!title) throw new Error("bad_title");
  const admin = createAdminClient();
  const targets = [...new Set(profileIds)];
  if (!targets.length) return { done: 0, skipped: [] };

  const { data: removed, error } = await admin
    .from("user_titles")
    .delete()
    .eq("title_id", titleId)
    .in("profile_id", targets)
    .select("profile_id");
  if (error) throw error;

  let cleared: string[] = [];
  if (mode === "reset") {
    const { data, error: clearError } = await admin
      .from("title_revocations")
      .delete()
      .eq("title_id", titleId)
      .in("profile_id", targets)
      .select("profile_id");
    if (clearError) throw clearError;
    cleared = ((data ?? []) as { profile_id: string }[]).map((r) => r.profile_id);

    // 이 칭호에만 쓰는 일회성 기록도 지워야 조건을 다시 채워야 받는다
    const kinds = RESET_EVENTS[titleId];
    if (kinds) {
      const { error: eventError } = await admin
        .from("activity_events")
        .delete()
        .in("kind", kinds)
        .in("profile_id", targets);
      if (eventError) throw eventError;
    }
  } else if (!title.manual) {
    const { error: revokeError } = await admin.from("title_revocations").upsert(
      targets.map((profile_id) => ({ profile_id, title_id: titleId, revoked_by: user.id })),
      { onConflict: "profile_id,title_id" },
    );
    if (revokeError) throw revokeError;
  }

  // 대표 칭호였으면 뗀다
  const { error: unequipError } = await admin
    .from("profiles")
    .update({ title_main: null })
    .eq("title_main", titleId)
    .in("id", targets);
  if (unequipError) throw unequipError;

  // 칭호를 뺐거나 빼앗은 기록을 지운 사람 수
  const changed = new Set([...((removed ?? []) as { profile_id: string }[]).map((r) => r.profile_id), ...cleared]);
  return { done: changed.size, skipped: [] };
}
