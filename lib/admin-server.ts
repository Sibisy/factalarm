import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { countBy, dailyCounts, topEntries } from "./admin-stats";
import { STAGES } from "./stage-labels";
import { createAdminClient } from "./supabase/admin";
import { createUserClient } from "./supabase/server";

// 관리자 화면용 서버 코드. 모든 함수는 requireAdmin을 통과한 요청에서만 부른다.

// 관리자 확인 방법 두 가지:
// 1) 관리자 로그인 화면으로 들어옴: 세션이 비밀번호 확인용 계정 자체다 (mode: credential)
// 2) 앱에서 관리자 아이디로 로그인함: 이 폰이 관리자 계정 프로필에 연결돼 있다 (mode: device)
export type AdminMode = "credential" | "device";

export async function getAdminUser(): Promise<{ id: string; username: string | null; mode: AdminMode } | null> {
  const { data: auth } = await (await createUserClient()).auth.getUser();
  if (!auth.user) return null;
  const admin = createAdminClient();

  // 이 세션(또는 이 폰)이 연결된 계정을 찾는다.
  const [{ data: direct }, { data: device }] = await Promise.all([
    admin.from("profile_accounts").select("username, credential_user_id").eq("credential_user_id", auth.user.id).maybeSingle(),
    admin.from("profile_devices").select("profile_id").eq("auth_user_id", auth.user.id).maybeSingle(),
  ]);
  let account = direct;
  if (!account && device) {
    const { data } = await admin
      .from("profile_accounts")
      .select("username, credential_user_id")
      .eq("profile_id", device.profile_id)
      .maybeSingle();
    account = data;
  }
  if (!account) return null;

  const { data: isAdmin, error } = await admin
    .from("admin_users")
    .select("auth_user_id")
    .eq("auth_user_id", account.credential_user_id)
    .maybeSingle();
  if (error) throw error;
  if (!isAdmin) return null;

  return {
    id: account.credential_user_id,
    username: account.username,
    mode: account.credential_user_id === auth.user.id ? "credential" : "device",
  };
}

export type AdminUser = { id: string; username: string | null; mode: AdminMode };

// 관리자가 아니면 오류 응답을, 맞으면 관리자 정보를 돌려준다.
export async function requireAdmin(): Promise<AdminUser | NextResponse> {
  const user = await getAdminUser().catch(() => null);
  return user ?? NextResponse.json({ error: "forbidden" }, { status: 403 });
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

  const [claimsResult, profilesResult, accountsResult, pushResult, followResult, openDisputes] =
    await Promise.all([
      admin.from("claims").select("id, stage, category, created_at, hidden, is_test"),
      admin.from("profiles").select("id, school_code, created_at"),
      admin.from("profile_accounts").select("profile_id, created_at"),
      admin.from("push_subscriptions").select("user_id, created_at"),
      admin.from("claim_followers").select("claim_id, user_id, created_at"),
      admin.from("disputes").select("*", { count: "exact", head: true }).eq("status", "open"),
    ]);
  for (const result of [claimsResult, profilesResult, accountsResult, pushResult, followResult, openDisputes]) {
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
    schools: topEntries(
      countBy(
        profiles.filter(({ school_code }) => school_code),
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

export type AdminAction = z.infer<typeof actionRowSchema> & { adminName: string | null };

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
  return rows.map((row) => ({ ...row, adminName: row.admin_user_id ? (names.get(row.admin_user_id) ?? null) : null }));
}

const disputeRowSchema = z.object({
  id: z.string().uuid(),
  reason: z.string(),
  evidence_url: z.string().nullable(),
  status: z.enum(["open", "reviewed", "closed"]),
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
  created_at: z.string(),
  profile: z.object({ id: z.string().uuid(), nickname: z.string().nullable(), school_code: z.string().nullable() }),
});

export type AdminMember = {
  username: string;
  nickname: string | null;
  schoolCode: string | null;
  joinedAt: string;
  follows: number;
  pushEnabled: boolean;
};

// 가입한 사람 명단. 우리가 가진 정보는 아이디·닉네임·학교 코드뿐이다.
export async function listMembers(): Promise<AdminMember[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("profile_accounts")
    .select("username, created_at, profile:profiles(id, nickname, school_code)")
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

  return rows.map(({ username, created_at, profile }) => ({
    username,
    nickname: profile.nickname,
    schoolCode: profile.school_code,
    joinedAt: created_at,
    follows: counts[profile.id] ?? 0,
    pushEnabled: pushUsers.has(profile.id),
  }));
}
