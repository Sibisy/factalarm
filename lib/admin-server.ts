import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ADMIN_ROLES, ADMIN_TITLE_ID, ADMIN_TITLE_IDS, hasRole, type AdminRole } from "./admin-roles";
import { countBy, dailyCounts, topEntries } from "./admin-stats";
import { correctionSchema } from "./correction";
import { STAGES } from "./stage-labels";
import { createAdminClient } from "./supabase/admin";
import { createUserClient } from "./supabase/server";
import { TITLE_BY_ID } from "./titles/catalog";

// 관리자 화면용 서버 코드. 모든 함수는 requireAdmin을 통과한 요청에서만 부른다.

export type { AdminRole };

export async function getAdminUser(): Promise<AdminUser | null> {
  const { data: auth } = await (await createUserClient()).auth.getUser();
  if (!auth.user) return null;

  // 두 가지를 동시에 물어봐서 기다리는 시간을 줄인다.
  const admin = createAdminClient();
  const [{ data, error }, { data: account }] = await Promise.all([
    admin.from("admin_users").select("auth_user_id, role").eq("auth_user_id", auth.user.id).maybeSingle(),
    admin.from("profile_accounts").select("username").eq("credential_user_id", auth.user.id).maybeSingle(),
  ]);
  if (error) throw error;
  if (!data) return null;

  const role = z.enum(ADMIN_ROLES).catch("sub").parse((data as { role?: unknown }).role);
  return { id: auth.user.id, username: account?.username ?? null, role };
}

export type AdminUser = { id: string; username: string | null; role: AdminRole };

// 관리자가 아니면 오류 응답을, 맞으면 관리자 정보를 돌려준다.
export async function requireAdmin(): Promise<AdminUser | NextResponse> {
  const user = await getAdminUser().catch(() => null);
  return user ?? NextResponse.json({ error: "forbidden" }, { status: 403 });
}

// 단계가 모자라면 오류 응답을 돌려준다 (권한 표: docs/TITLES.md)
export async function requireRole(min: AdminRole): Promise<AdminUser | NextResponse> {
  const user = await requireAdmin();
  if (user instanceof NextResponse) return user;
  return hasRole(user.role, min) ? user : NextResponse.json({ error: "role_required", min }, { status: 403 });
}

// 최고 관리자만 할 수 있는 일 (칭호 관리, 관리자 임명)
export async function requireSuperAdmin(): Promise<AdminUser | NextResponse> {
  return requireRole("super");
}

// 관리자가 한 일을 남긴다. 기록이 실패해도 본래 작업은 막지 않는다.
export async function logAdminAction(
  user: AdminUser,
  action: string,
  target: string | null,
  detail: Record<string, unknown> | null = null,
): Promise<void> {
  const { error } = await createAdminClient()
    .from("admin_actions")
    .insert({ admin_user_id: user.id, action, target, detail });
  if (error) console.error("관리자 활동 기록 실패", error);
}

const NOTICE_MAX = 200;
export const noticeSchema = z.string().trim().max(NOTICE_MAX);

export async function getSettings(): Promise<{ statsSince: string; notice: string }> {
  const { data, error } = await createAdminClient().from("app_settings").select("key, value");
  if (error) throw error;
  const values = Object.fromEntries(data.map(({ key, value }) => [key, value]));
  const statsSince = z.string().catch(new Date(0).toISOString()).parse(values.stats_since);
  const notice = z.string().catch("").parse(values.notice);
  return { statsSince, notice };
}

export async function setSetting(key: "stats_since" | "notice", value: string): Promise<void> {
  const { error } = await createAdminClient()
    .from("app_settings")
    .upsert({ key, value, updated_at: new Date().toISOString() });
  if (error) throw error;
}

async function getAdminProfileIds(): Promise<Set<string>> {
  const admin = createAdminClient();
  const { data: admins, error } = await admin.from("admin_users").select("auth_user_id");
  if (error) throw error;
  if (admins.length === 0) return new Set();
  const { data: devices, error: deviceError } = await admin
    .from("profile_devices")
    .select("profile_id")
    .in(
      "auth_user_id",
      admins.map(({ auth_user_id }) => auth_user_id),
    );
  if (deviceError) throw deviceError;
  return new Set(devices.map(({ profile_id }) => profile_id));
}

const DAY_MS = 24 * 60 * 60 * 1000;

// 통계: 기준일 이후에 생긴 것만, 테스트 소문과 관리자 계정은 빼고 센다.
export async function getStats() {
  const admin = createAdminClient();
  const [{ statsSince }, adminProfiles] = await Promise.all([getSettings(), getAdminProfileIds()]);
  const recent = new Date(Date.now() - 14 * DAY_MS).toISOString();
  const after = (createdAt: string) => Date.parse(createdAt) >= Date.parse(statsSince);

  const [claimsResult, profilesResult, accountsResult, pushResult, followResult, openDisputes, schoolsResult] =
    await Promise.all([
      admin.from("claims").select("id, stage, category, created_at, hidden, is_test"),
      admin.from("profiles").select("id, school_code, created_at"),
      admin.from("profile_accounts").select("profile_id, created_at"),
      admin.from("push_subscriptions").select("user_id, created_at"),
      admin.from("claim_followers").select("claim_id, user_id, created_at"),
      admin.from("disputes").select("*", { count: "exact", head: true }).eq("status", "open"),
      admin.from("schools").select("code, name, is_test, hidden"),
    ]);
  for (const result of [claimsResult, profilesResult, accountsResult, pushResult, followResult, openDisputes, schoolsResult]) {
    if (result.error) throw result.error;
  }

  const allClaims = z
    .array(
      z.object({
        id: z.string(),
        stage: z.enum(STAGES),
        category: z.string(),
        created_at: z.string(),
        hidden: z.boolean(),
        is_test: z.boolean(),
      }),
    )
    .parse(claimsResult.data);
  const claims = allClaims.filter(({ is_test, created_at }) => !is_test && after(created_at));
  const realClaimIds = new Set(claims.map(({ id }) => id));

  const schoolRows = z
    .array(z.object({ code: z.string(), name: z.string(), is_test: z.boolean(), hidden: z.boolean() }))
    .parse(schoolsResult.data);
  const excludedSchools = new Set(schoolRows.filter(({ is_test, hidden }) => is_test || hidden).map(({ code }) => code));

  const profiles = z
    .array(z.object({ id: z.string(), school_code: z.string().nullable(), created_at: z.string() }))
    .parse(profilesResult.data)
    .filter(({ id, created_at }) => !adminProfiles.has(id) && after(created_at));
  const accounts = z
    .array(z.object({ profile_id: z.string(), created_at: z.string() }))
    .parse(accountsResult.data)
    .filter(({ profile_id, created_at }) => !adminProfiles.has(profile_id) && after(created_at));
  const pushes = z
    .array(z.object({ user_id: z.string(), created_at: z.string() }))
    .parse(pushResult.data)
    .filter(({ user_id, created_at }) => !adminProfiles.has(user_id) && after(created_at));
  const follows = z
    .array(z.object({ claim_id: z.string(), user_id: z.string(), created_at: z.string() }))
    .parse(followResult.data)
    .filter(({ claim_id, user_id }) => realClaimIds.has(claim_id) && !adminProfiles.has(user_id));

  // 사용자: 기기 수가 아니라 실제로 써 본 사람 (궁금해요를 눌렀거나, 가입했거나, 학교 코드를 넣은 사람)
  const activeIds = new Set([
    ...follows.map(({ user_id }) => user_id),
    ...accounts.map(({ profile_id }) => profile_id),
    ...profiles.filter(({ school_code }) => school_code).map(({ id }) => id),
  ]);
  const users = profiles.filter(({ id }) => activeIds.has(id));

  return {
    statsSince,
    excluded: {
      testClaims: allClaims.filter(({ is_test }) => is_test).length,
      beforeSince: allClaims.filter(({ is_test, created_at }) => !is_test && !after(created_at)).length,
      adminProfiles: adminProfiles.size,
    },
    totals: {
      claims: claims.length,
      hiddenClaims: claims.filter(({ hidden }) => hidden).length,
      users: users.length,
      accounts: accounts.length,
      pushSubscriptions: pushes.length,
      follows: follows.length,
      openDisputes: openDisputes.count ?? 0,
    },
    stages: countBy(claims, ({ stage }) => stage),
    categories: countBy(claims, ({ category }) => category),
    daily: dailyCounts(
      claims.filter(({ created_at }) => created_at >= recent).map(({ created_at }) => created_at),
      14,
      new Date(),
    ),
    // 테스트·숨긴 학교는 빼고, 코드 대신 이름을 함께 보낸다
    schoolNames: Object.fromEntries(schoolRows.map(({ code, name }) => [code, name])) as Record<string, string>,
    schools: topEntries(
      countBy(
        profiles.filter(({ school_code }) => school_code && !excludedSchools.has(school_code)),
        ({ school_code }) => school_code ?? "",
      ),
      10,
    ),
  };
}

export type AdminStats = Awaited<ReturnType<typeof getStats>>;

const actionRowSchema = z.object({
  id: z.string(),
  action: z.string(),
  target: z.string().nullable(),
  detail: z.record(z.string(), z.unknown()).nullable(),
  created_at: z.string(),
  admin_user_id: z.string().nullable(),
});

// titleNames: 칭호를 주고 뺏은 기록이면 칭호 이름 (칭호 목록은 서버에만 있어서 여기서 붙인다)
export type AdminAction = z.infer<typeof actionRowSchema> & { adminName: string | null; titleNames: string[] };

// 칭호 기록의 대상은 칭호 ID(칭호 관리)이거나, 프로필 ID + detail.titleIds(회원별 관리)다
function titleNamesOf({ action, target, detail }: z.infer<typeof actionRowSchema>): string[] {
  if (!action.startsWith("title_")) return [];
  const ids = target && TITLE_BY_ID.has(target) ? [target] : Array.isArray(detail?.titleIds) ? detail.titleIds : [];
  return ids.map((id) => (typeof id === "string" ? (TITLE_BY_ID.get(id)?.name ?? id) : "")).filter(Boolean);
}

export async function listAdminActions(): Promise<AdminAction[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("admin_actions")
    .select("id, action, target, detail, created_at, admin_user_id")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  const rows = z.array(actionRowSchema).parse(data);

  const ids = [...new Set(rows.map(({ admin_user_id }) => admin_user_id).filter((id) => id !== null))];
  const names = new Map<string, string>();
  if (ids.length > 0) {
    const { data: accounts } = await admin
      .from("profile_accounts")
      .select("username, credential_user_id")
      .in("credential_user_id", ids);
    for (const { username, credential_user_id } of accounts ?? []) names.set(credential_user_id, username);
  }
  return rows.map((row) => ({
    ...row,
    adminName: row.admin_user_id ? (names.get(row.admin_user_id) ?? null) : null,
    titleNames: titleNamesOf(row),
  }));
}

const disputeRowSchema = z.object({
  id: z.string().uuid(),
  reason: z.string(),
  evidence_url: z.string().nullable(),
  status: z.enum(["open", "reviewed", "accepted", "closed"]),
  created_at: z.string(),
  claim: z.object({ id: z.string().uuid(), text: z.string(), stage: z.enum(STAGES) }),
});

export type AdminDispute = z.infer<typeof disputeRowSchema>;

export async function listDisputes(): Promise<AdminDispute[]> {
  const { data, error } = await createAdminClient()
    .from("disputes")
    .select("id, reason, evidence_url, status, created_at, claim:claims(id, text, stage)")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return z.array(disputeRowSchema).parse(data);
}

export async function setDisputeStatus(id: string, status: AdminDispute["status"]): Promise<void> {
  const { error } = await createAdminClient().from("disputes").update({ status }).eq("id", id);
  if (error) throw error;
}

const claimRowSchema = z.object({
  id: z.string().uuid(),
  text: z.string(),
  stage: z.enum(STAGES),
  category: z.string(),
  created_at: z.string(),
  hidden: z.boolean(),
  is_test: z.boolean(),
});

export type AdminClaim = z.infer<typeof claimRowSchema> & { followers: number; disputes: number };

export async function listClaims(search: string): Promise<AdminClaim[]> {
  const admin = createAdminClient();
  let query = admin
    .from("claims")
    .select("id, text, stage, category, created_at, hidden, is_test")
    .order("created_at", { ascending: false })
    .limit(100);
  if (search) query = query.ilike("text", `%${search.replace(/[%_\\]/g, "\\$&")}%`);
  const { data, error } = await query;
  if (error) throw error;
  const claims = z.array(claimRowSchema).parse(data);
  const ids = claims.map(({ id }) => id);
  if (ids.length === 0) return [];

  const [follows, disputes] = await Promise.all([
    admin.from("claim_followers").select("claim_id").in("claim_id", ids),
    admin.from("disputes").select("claim_id").in("claim_id", ids),
  ]);
  if (follows.error) throw follows.error;
  if (disputes.error) throw disputes.error;
  const followCounts = countBy(follows.data, ({ claim_id }) => claim_id);
  const disputeCounts = countBy(disputes.data, ({ claim_id }) => claim_id);

  return claims.map((claim) => ({
    ...claim,
    followers: followCounts[claim.id] ?? 0,
    disputes: disputeCounts[claim.id] ?? 0,
  }));
}

export async function setClaimTest(id: string, isTest: boolean): Promise<void> {
  const { error } = await createAdminClient().from("claims").update({ is_test: isTest }).eq("id", id);
  if (error) throw error;
}

export async function setClaimHidden(id: string, hidden: boolean): Promise<void> {
  const { error } = await createAdminClient()
    .from("claims")
    .update({ hidden, hidden_at: hidden ? new Date().toISOString() : null })
    .eq("id", id);
  if (error) throw error;
}

const memberRowSchema = z.object({
  username: z.string(),
  credential_user_id: z.string().uuid(),
  created_at: z.string(),
  profile: z.object({
    id: z.string().uuid(),
    nickname: z.string().nullable(),
    school_code: z.string().nullable(),
    blocked_at: z.string().nullable(),
  }),
});

export type AdminMember = {
  profileId: string;
  username: string;
  nickname: string | null;
  schoolCode: string | null;
  joinedAt: string;
  follows: number;
  pushEnabled: boolean;
  blocked: boolean; // 관리자가 차단함 (0019)
  // 관리자 단계 (관리자가 아니면 null)
  role: AdminRole | null;
};

// 가입한 사람 명단. 우리가 가진 정보는 아이디·닉네임·학교 코드뿐이다.
export async function listMembers(): Promise<AdminMember[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("profile_accounts")
    .select("username, credential_user_id, created_at, profile:profiles(id, nickname, school_code, blocked_at)")
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw error;
  const rows = z.array(memberRowSchema).parse(data);
  const ids = rows.map(({ profile }) => profile.id);
  if (ids.length === 0) return [];

  const { data: follows, error: followError } = await admin
    .from("claim_followers")
    .select("user_id")
    .in("user_id", ids);
  if (followError) throw followError;
  const counts = countBy(follows, ({ user_id }) => user_id);

  const { data: pushes, error: pushError } = await admin
    .from("push_subscriptions")
    .select("user_id")
    .in("user_id", ids);
  if (pushError) throw pushError;
  const pushUsers = new Set(pushes.map(({ user_id }) => user_id));

  const { data: admins, error: adminError } = await admin.from("admin_users").select("auth_user_id, role");
  if (adminError) throw adminError;
  const roles = new Map(
    (admins as { auth_user_id: string; role: string }[]).map(({ auth_user_id, role }) => [
      auth_user_id,
      z.enum(ADMIN_ROLES).catch("sub").parse(role),
    ]),
  );

  return rows.map(({ username, credential_user_id, created_at, profile }) => ({
    profileId: profile.id,
    username,
    nickname: profile.nickname,
    schoolCode: profile.school_code,
    joinedAt: created_at,
    follows: counts[profile.id] ?? 0,
    pushEnabled: pushUsers.has(profile.id),
    blocked: profile.blocked_at !== null,
    role: roles.get(credential_user_id) ?? null,
  }));
}

export type SetRoleResult = "ok" | "no_account" | "last_super";

// 관리자 임명·단계 바꾸기·해제 (최고 관리자만). role이 null이면 해제.
// 바꿀 때 관리자 칭호도 단계에 맞춰 다시 붙인다. 그 뒤에는 최고 관리자가 칭호 관리에서 따로 고칠 수 있다.
export async function setMemberRole(actor: AdminUser, profileId: string, role: AdminRole | null): Promise<SetRoleResult> {
  const admin = createAdminClient();
  const { data: account, error: accountError } = await admin
    .from("profile_accounts")
    .select("credential_user_id")
    .eq("profile_id", profileId)
    .maybeSingle();
  if (accountError) throw accountError;
  if (!account) return "no_account";
  const authUserId = (account as { credential_user_id: string }).credential_user_id;

  // 최고 관리자가 한 명도 없게 되는 것은 막는다
  const { data: current, error: currentError } = await admin
    .from("admin_users")
    .select("role")
    .eq("auth_user_id", authUserId)
    .maybeSingle();
  if (currentError) throw currentError;
  if ((current as { role?: string } | null)?.role === "super" && role !== "super") {
    const { count, error } = await admin
      .from("admin_users")
      .select("auth_user_id", { count: "exact", head: true })
      .eq("role", "super");
    if (error) throw error;
    if ((count ?? 0) <= 1) return "last_super";
  }

  const { error: roleError } =
    role === null
      ? await admin.from("admin_users").delete().eq("auth_user_id", authUserId)
      : await admin.from("admin_users").upsert({ auth_user_id: authUserId, role }, { onConflict: "auth_user_id" });
  if (roleError) throw roleError;

  const { error: clearError } = await admin
    .from("user_titles")
    .delete()
    .eq("profile_id", profileId)
    .in("title_id", ADMIN_TITLE_IDS);
  if (clearError) throw clearError;
  if (role) {
    // seen_at이 비어 있어서 그 사람 화면에 "관리자로 임명됐어요" 알림이 뜬다
    const { error: grantError } = await admin
      .from("user_titles")
      .insert({ profile_id: profileId, title_id: ADMIN_TITLE_ID[role], granted_by: actor.id });
    if (grantError) throw grantError;
  }
  return "ok";
}

// 관리자 화면 안에서 소문 하나를 자세히 본다 (숨긴 소문도 보인다). 기사 본문은 없고 제목·짧은 요약·링크만.
const claimDetailSchema = z.object({
  id: z.string().uuid(),
  text: z.string(),
  stage: z.enum(STAGES),
  category: z.string(),
  created_at: z.string(),
  last_checked_at: z.string().nullable(),
  hidden: z.boolean(),
  is_test: z.boolean(),
  correction: correctionSchema.nullable(),
  post: z.object({ raw_url: z.string() }).nullable(),
});
const claimDetailArticleSchema = z.object({
  relation: z.enum(["refutes", "supports", "unrelated", "mentions_only"]),
  confidence: z.number(),
  summary: z.string().nullable(),
  is_submitted: z.boolean(),
  article: z.object({
    url: z.string(),
    title: z.string(),
    press: z.string().nullable(),
    domain: z.string(),
    published_at: z.string().nullable(),
  }),
});

export async function getClaimDetail(id: string) {
  const admin = createAdminClient();
  const [claim, articles, timeline, follows, disputes] = await Promise.all([
    admin
      .from("claims")
      .select("id, text, stage, category, created_at, last_checked_at, hidden, is_test, correction, post:posts(raw_url)")
      .eq("id", id)
      .maybeSingle(),
    admin
      .from("claim_articles")
      .select("relation, confidence, summary, is_submitted, article:articles(url, title, press, domain, published_at)")
      .eq("claim_id", id),
    admin.from("timeline_events").select("message, created_at").eq("claim_id", id).order("created_at"),
    admin.from("claim_followers").select("claim_id", { count: "exact", head: true }).eq("claim_id", id),
    admin
      .from("disputes")
      .select("id, reason, evidence_url, status, created_at")
      .eq("claim_id", id)
      .order("created_at", { ascending: false }),
  ]);
  for (const result of [claim, articles, timeline, follows, disputes]) if (result.error) throw result.error;
  if (!claim.data) return null;
  return {
    claim: claimDetailSchema.parse(claim.data),
    articles: z.array(claimDetailArticleSchema).parse(articles.data),
    timeline: z.array(z.object({ message: z.string(), created_at: z.string() })).parse(timeline.data),
    followers: follows.count ?? 0,
    disputes: z.array(disputeRowSchema.omit({ claim: true })).parse(disputes.data),
  };
}

export type AdminClaimDetail = NonNullable<Awaited<ReturnType<typeof getClaimDetail>>>;
