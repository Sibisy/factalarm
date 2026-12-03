import { z } from "zod";
import { clearProfileCache, ensureProfile } from "./auth";
import { hashRecoveryCode, generateRecoveryCode } from "./recovery";
import { STAGES } from "./stage-labels";
import { createClient } from "./supabase/client";
import { requestTitleCheck } from "./titles/client";
import { assertCanWrite } from "./write-guard";

const boardRowSchema = z.object({
  claim_id: z.string().uuid(),
  claim_text: z.string(),
  stage: z.enum(STAGES),
  followers: z.number(),
  stage_changed_at: z.string().nullable(),
});

export type BoardRow = z.infer<typeof boardRowSchema>;

export const profileFormSchema = z.object({
  nickname: z.string().trim().max(20, "닉네임은 20자 안으로 적어 주세요."),
});

export const disputeSchema = z.object({
  reason: z.string().trim().min(1, "사유를 적어 주세요.").max(500, "500자 안으로 적어 주세요."),
  evidenceUrl: z.union([z.literal(""), z.string().url("근거 링크를 확인해 주세요.")]),
});

// 학교 코드는 lib/schools.ts의 학교 만들기·들어가기로만 바꾼다.
export async function saveProfile(nickname: string): Promise<void> {
  const profile = await ensureProfile();

  const { error } = await createClient()
    .from("profiles")
    .update({
      nickname: nickname || null,
    })
    .eq("id", profile.id);
  if (error) throw error;

  clearProfileCache();
  requestTitleCheck();
}

export async function listSchoolBoard(): Promise<BoardRow[]> {
  await ensureProfile();

  const { data, error } = await createClient().rpc("school_board");
  if (error) throw error;

  return z.array(boardRowSchema).parse(data);
}

const topRowSchema = z.object({
  claim_id: z.string().uuid(),
  claim_text: z.string(),
  stage: z.enum(STAGES),
  new_followers: z.number(),
});

export type TopRow = z.infer<typeof topRowSchema>;

// 우리 학교 이번 주 TOP 5 (최근 7일 새 궁금해요 수)
export async function listSchoolTopWeek(): Promise<TopRow[]> {
  await ensureProfile();
  const { data, error } = await createClient().rpc("school_top_week");
  if (error) throw error;
  return z.array(topRowSchema).parse(data);
}

export async function isFollowingClaim(claimId: string): Promise<boolean> {
  const { data, error } = await createClient()
    .from("claim_followers")
    .select("claim_id")
    .eq("claim_id", claimId)
    .maybeSingle();
  if (error) throw error;

  return data !== null;
}

export async function submitDispute(claimId: string, reason: string, evidenceUrl: string) {
  const profile = await ensureProfile();
  await assertCanWrite("disputes");

  const { error } = await createClient().from("disputes").insert({
    claim_id: claimId,
    user_id: profile.id,
    reason,
    evidence_url: evidenceUrl || null,
  });
  if (error) throw error;
}

export type EvidenceResult = "checked" | "too_many" | "blocked" | "paused" | "unreadable" | "failed";

export async function submitEvidence(claimId: string, url: string): Promise<EvidenceResult> {
  const response = await fetch(`/api/claims/${claimId}/evidence`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
  if (response.ok) return "checked";
  if (response.status === 429) return "too_many";
  if (response.status === 403) {
    const { error } = ((await response.json().catch(() => ({}))) ?? {}) as { error?: string };
    if (error === "blocked" || error === "paused") return error;
  }
  if (response.status === 422 || response.status === 400) return "unreadable";
  return "failed";
}

// 원문은 이 기기 화면에만 보여주고, 서버에는 해시만 보낸다.
export async function createRecoveryCode(): Promise<string> {
  await ensureProfile();

  const code = generateRecoveryCode();
  const { error } = await createClient().rpc("set_recovery_code", {
    p_code_hash: await hashRecoveryCode(code),
  });
  if (error) throw error;

  return code;
}

export async function redeemRecoveryCode(code: string): Promise<boolean> {
  await ensureProfile();

  const { data, error } = await createClient().rpc("redeem_recovery_code", {
    p_code_hash: await hashRecoveryCode(code),
  });
  if (error) throw error;

  clearProfileCache();
  return z.boolean().parse(data);
}
