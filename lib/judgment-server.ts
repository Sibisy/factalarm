import "server-only";
import { z } from "zod";
import { correctionSchema, SIGNAL_CODES, type SignalCode } from "./correction";
import {
  canJudge,
  compareJudgment,
  grownSignals,
  VERDICT_CODES,
  type Comparison,
  type JudgmentInput,
  type VerdictCode,
} from "./judgment";
import { STAGES, type Stage } from "./stage-labels";
import { createAdminClient } from "./supabase/admin";

// 내 판단 먼저 남기기: 저장, 대조, 지우기. 판단은 서버만 읽고 쓴다 (나만 봄).

const rowSchema = z.object({
  claim_id: z.string(),
  verdict: z.enum(VERDICT_CODES),
  signals: z.array(z.enum(SIGNAL_CODES)),
  created_at: z.string(),
  claim: z.object({ stage: z.enum(STAGES), correction: correctionSchema.nullable().catch(null) }),
});
type Row = z.infer<typeof rowSchema>;

export type MyJudgment = {
  verdict: VerdictCode;
  signals: SignalCode[];
  createdAt: string;
  comparison: Comparison;
  // 지난번에 놓쳤다가 이번에 잡은 특징
  grown: SignalCode[];
};

export type JudgmentState = { canJudge: boolean; judgment: MyJudgment | null };

async function myRows(profileId: string): Promise<Row[]> {
  const { data, error } = await createAdminClient()
    .from("claim_judgments")
    .select("claim_id, verdict, signals, created_at, claim:claims(stage, correction)")
    .eq("profile_id", profileId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return z.array(rowSchema).parse(data ?? []);
}

function compareRow(row: Row): Comparison {
  return compareJudgment(row, row.claim.stage, row.claim.correction?.signals ?? null);
}

export async function getJudgmentState(profileId: string, claimId: string, stage: Stage): Promise<JudgmentState> {
  const rows = await myRows(profileId);
  const index = rows.findIndex((r) => r.claim_id === claimId);
  if (index < 0) return { canJudge: canJudge(stage), judgment: null };

  const row = rows[index];
  const comparison = compareRow(row);
  const missedBefore = rows.slice(0, index).flatMap((r) => compareRow(r).missed);
  return {
    canJudge: false,
    judgment: {
      verdict: row.verdict,
      signals: row.signals,
      createdAt: row.created_at,
      comparison,
      grown: grownSignals(comparison.caught, missedBefore),
    },
  };
}

export type SaveResult = "saved" | "locked" | "closed";

// 한 번 남기면 고칠 수 없다. 결과가 이미 나온 소문에는 남길 수 없다.
export async function saveJudgment(profileId: string, claimId: string, stage: Stage, input: JudgmentInput): Promise<SaveResult> {
  if (!canJudge(stage)) return "closed";
  const { data, error } = await createAdminClient()
    .from("claim_judgments")
    .upsert(
      { claim_id: claimId, profile_id: profileId, verdict: input.verdict, signals: input.signals, stage_at_judge: stage },
      { onConflict: "claim_id,profile_id", ignoreDuplicates: true },
    )
    .select("claim_id");
  if (error) throw error;
  return (data ?? []).length ? "saved" : "locked";
}

export async function deleteMyJudgments(profileId: string): Promise<number> {
  const { data, error } = await createAdminClient()
    .from("claim_judgments")
    .delete()
    .eq("profile_id", profileId)
    .select("claim_id");
  if (error) throw error;
  return (data ?? []).length;
}

// 알림에 "내 판단과 비교해 보세요"를 붙일 사람
export async function judgedProfileIds(claimId: string): Promise<Set<string>> {
  const { data, error } = await createAdminClient().from("claim_judgments").select("profile_id").eq("claim_id", claimId);
  if (error) throw error;
  return new Set(((data ?? []) as { profile_id: string }[]).map((r) => r.profile_id));
}

// 칭호용: 남긴 판단 수와 결과와 같은 방향이었던 판단
export async function judgmentStatsRows(profileId: string): Promise<{ verdict: VerdictCode; stage: Stage }[]> {
  return (await myRows(profileId)).map((r) => ({ verdict: r.verdict, stage: r.claim.stage }));
}
