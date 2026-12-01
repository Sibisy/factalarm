import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { countBy, dailyCounts, topEntries } from "./admin-stats";
import { STAGES } from "./stage-labels";
import { createAdminClient } from "./supabase/admin";
import { createUserClient } from "./supabase/server";

// 관리자 화면용 서버 코드. 모든 함수는 requireAdmin을 통과한 요청에서만 부른다.

export async function getAdminUser(): Promise<{ id: string; username: string | null } | null> {
  const { data: auth } = await (await createUserClient()).auth.getUser();
  if (!auth.user) return null;

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("admin_users")
    .select("auth_user_id")
    .eq("auth_user_id", auth.user.id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  const { data: account } = await admin
    .from("profile_accounts")
    .select("username")
    .eq("credential_user_id", auth.user.id)
    .maybeSingle();
  return { id: auth.user.id, username: account?.username ?? null };
}

// 관리자가 아니면 오류 응답을, 맞으면 null을 돌려준다.
export async function requireAdmin(): Promise<NextResponse | null> {
  const user = await getAdminUser().catch(() => null);
  return user ? null : NextResponse.json({ error: "forbidden" }, { status: 403 });
}

async function countRows(table: string, openOnly = false): Promise<number> {
  const query = createAdminClient().from(table).select("*", { count: "exact", head: true });
  const { count, error } = await (openOnly ? query.eq("status", "open") : query);
  if (error) throw error;
  return count ?? 0;
}

export async function getStats() {
  const admin = createAdminClient();
  const since = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();

  const [claimsResult, profilesResult, profiles, accounts, pushes, follows, openDisputes] = await Promise.all([
    admin.from("claims").select("stage, category, created_at, hidden"),
    admin.from("profiles").select("school_code"),
    countRows("profiles"),
    countRows("profile_accounts"),
    countRows("push_subscriptions"),
    countRows("claim_followers"),
    countRows("disputes", true),
  ]);
  if (claimsResult.error) throw claimsResult.error;
  if (profilesResult.error) throw profilesResult.error;

  const claims = z
    .array(z.object({ stage: z.enum(STAGES), category: z.string(), created_at: z.string(), hidden: z.boolean() }))
    .parse(claimsResult.data);
  const schools = z.array(z.object({ school_code: z.string().nullable() })).parse(profilesResult.data);

  return {
    totals: {
      claims: claims.length,
      hiddenClaims: claims.filter(({ hidden }) => hidden).length,
      profiles,
      accounts,
      pushSubscriptions: pushes,
      follows,
      openDisputes,
    },
    stages: countBy(claims, ({ stage }) => stage),
    categories: countBy(claims, ({ category }) => category),
    daily: dailyCounts(
      claims.filter(({ created_at }) => created_at >= since).map(({ created_at }) => created_at),
      14,
      new Date(),
    ),
    schools: topEntries(
      countBy(
        schools.filter(({ school_code }) => school_code),
        ({ school_code }) => school_code ?? "",
      ),
      10,
    ),
  };
}

export type AdminStats = Awaited<ReturnType<typeof getStats>>;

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
});

export type AdminClaim = z.infer<typeof claimRowSchema> & { followers: number; disputes: number };

export async function listClaims(search: string): Promise<AdminClaim[]> {
  const admin = createAdminClient();
  let query = admin
    .from("claims")
    .select("id, text, stage, category, created_at, hidden")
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

  return rows.map(({ username, created_at, profile }) => ({
    username,
    nickname: profile.nickname,
    schoolCode: profile.school_code,
    joinedAt: created_at,
    follows: counts[profile.id] ?? 0,
  }));
}
