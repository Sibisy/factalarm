import "server-only";
import { z } from "zod";
import { getAdminUser } from "./admin-server";
import { createAdminClient } from "./supabase/admin";

// 관리자 통제 (마이그레이션 0019): 긴급 스위치, 하루 제한, 시연 패널, 사용자 차단

const limit = z.number().int().min(1).max(100);

const controlsSchema = z.object({
  pauses: z.object({
    claims: z.boolean(),
    schools: z.boolean(),
    disputes: z.boolean(),
    evidence: z.boolean(),
    signup: z.boolean(),
  }),
  limits: z.object({ claims: limit, disputes: limit, evidence: limit }),
  demoPanel: z.enum(["admins", "everyone"]),
});

export type Controls = z.infer<typeof controlsSchema>;

const DEFAULTS: Controls = {
  pauses: { claims: false, schools: false, disputes: false, evidence: false, signup: false },
  limits: { claims: 10, disputes: 10, evidence: 5 },
  demoPanel: "admins",
};

export async function getControls(): Promise<Controls> {
  const { data, error } = await createAdminClient()
    .from("app_settings")
    .select("key, value")
    .in("key", ["pauses", "daily_limits", "demo_panel"]);
  if (error) throw error;
  const values = Object.fromEntries((data ?? []).map(({ key, value }) => [key, value]));
  return {
    pauses: { ...DEFAULTS.pauses, ...(z.record(z.string(), z.boolean()).catch({}).parse(values.pauses) as object) },
    limits: { ...DEFAULTS.limits, ...(z.record(z.string(), z.number()).catch({}).parse(values.daily_limits) as object) },
    demoPanel: z.enum(["admins", "everyone"]).catch("admins").parse(values.demo_panel),
  };
}

// 바꿀 값만 받는다. 바뀐 뒤의 전체 값을 돌려준다.
export const controlsUpdateSchema = z.object({
  pauses: controlsSchema.shape.pauses.partial().optional(),
  limits: controlsSchema.shape.limits.partial().optional(),
  demoPanel: z.enum(["admins", "everyone"]).optional(),
});

export async function setControls(update: z.infer<typeof controlsUpdateSchema>): Promise<Controls> {
  const current = await getControls();
  const next = controlsSchema.parse({
    pauses: { ...current.pauses, ...update.pauses },
    limits: { ...current.limits, ...update.limits },
    demoPanel: update.demoPanel ?? current.demoPanel,
  });
  const updatedAt = new Date().toISOString();
  const { error } = await createAdminClient()
    .from("app_settings")
    .upsert([
      { key: "pauses", value: next.pauses, updated_at: updatedAt },
      { key: "daily_limits", value: next.limits, updated_at: updatedAt },
      { key: "demo_panel", value: next.demoPanel, updated_at: updatedAt },
    ]);
  if (error) throw error;
  return next;
}

// 시연 패널을 쓸 수 있는지: 설정이 everyone이거나 관리자
export async function canUseDemoPanel(): Promise<boolean> {
  const { demoPanel } = await getControls();
  if (demoPanel === "everyone") return true;
  return (await getAdminUser().catch(() => null)) !== null;
}

export async function isSignupPaused(): Promise<boolean> {
  return (await getControls()).pauses.signup;
}

// ── 사용자 차단 ──

export type BlockedUser = {
  profileId: string;
  username: string | null; // 가입 안 했으면 null
  nickname: string | null;
  blockedAt: string;
  reason: string | null;
  claims: number;
};

export async function listBlocked(): Promise<BlockedUser[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("profiles")
    .select("id, nickname, blocked_at, blocked_reason")
    .not("blocked_at", "is", null)
    .order("blocked_at", { ascending: false });
  if (error) throw error;
  const rows = (data ?? []) as { id: string; nickname: string | null; blocked_at: string; blocked_reason: string | null }[];
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const [accounts, claims] = await Promise.all([
    admin.from("profile_accounts").select("profile_id, username").in("profile_id", ids),
    admin.from("claims").select("created_by").in("created_by", ids),
  ]);
  if (accounts.error) throw accounts.error;
  if (claims.error) throw claims.error;
  const names = new Map((accounts.data ?? []).map((a) => [a.profile_id as string, a.username as string]));
  const counts = new Map<string, number>();
  for (const c of claims.data ?? []) counts.set(c.created_by as string, (counts.get(c.created_by as string) ?? 0) + 1);
  return rows.map((r) => ({
    profileId: r.id,
    username: names.get(r.id) ?? null,
    nickname: r.nickname,
    blockedAt: r.blocked_at,
    reason: r.blocked_reason,
    claims: counts.get(r.id) ?? 0,
  }));
}

// 차단할 사람을 소문·이의 제기·프로필 ID 중 하나로 찾는다
export const blockTargetSchema = z.union([
  z.object({ profileId: z.string().uuid() }),
  z.object({ claimId: z.string().uuid() }),
  z.object({ disputeId: z.string().uuid() }),
]);

export async function resolveProfileId(target: z.infer<typeof blockTargetSchema>): Promise<string | null> {
  if ("profileId" in target) return target.profileId;
  const admin = createAdminClient();
  if ("claimId" in target) {
    const { data, error } = await admin.from("claims").select("created_by").eq("id", target.claimId).maybeSingle();
    if (error) throw error;
    return (data?.created_by as string | null) ?? null;
  }
  const { data, error } = await admin.from("disputes").select("user_id").eq("id", target.disputeId).maybeSingle();
  if (error) throw error;
  return (data?.user_id as string | null) ?? null;
}

// 관리자는 차단할 수 없다 (실수로 관리자끼리 막는 것 방지)
export async function isAdminProfile(profileId: string): Promise<boolean> {
  const admin = createAdminClient();
  const [{ data: devices }, { data: accounts }, { data: admins }] = await Promise.all([
    admin.from("profile_devices").select("auth_user_id").eq("profile_id", profileId),
    admin.from("profile_accounts").select("credential_user_id").eq("profile_id", profileId),
    admin.from("admin_users").select("auth_user_id"),
  ]);
  const adminIds = new Set((admins ?? []).map((a) => a.auth_user_id as string));
  const mine = [...(devices ?? []).map((d) => d.auth_user_id as string), ...(accounts ?? []).map((a) => a.credential_user_id as string)];
  return mine.some((id) => adminIds.has(id));
}

export async function setBlocked(profileId: string, blocked: boolean, reason: string | null): Promise<boolean> {
  const { data, error } = await createAdminClient()
    .from("profiles")
    .update(blocked ? { blocked_at: new Date().toISOString(), blocked_reason: reason } : { blocked_at: null, blocked_reason: null })
    .eq("id", profileId)
    .select("id");
  if (error) throw error;
  return (data ?? []).length > 0;
}

// 부적절한 닉네임을 지운다 (랭킹에는 "익명"으로 보인다)
export async function clearNickname(profileId: string): Promise<boolean> {
  const { data, error } = await createAdminClient()
    .from("profiles")
    .update({ nickname: null })
    .eq("id", profileId)
    .select("id");
  if (error) throw error;
  return (data ?? []).length > 0;
}
