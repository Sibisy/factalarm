"use client";

import { z } from "zod";
import { ensureProfile } from "./auth";
import { SIGNAL_CODES } from "./correction";
import { VERDICT_CODES, type JudgmentInput } from "./judgment";
import { requestTitleCheck } from "./titles/client";

// 내 판단 먼저 남기기 (화면 쪽). 판단은 서버 API로만 읽고 쓴다.

const signalList = z.array(z.enum(SIGNAL_CODES));
const stateSchema = z.object({
  canJudge: z.boolean(),
  judgment: z
    .object({
      verdict: z.enum(VERDICT_CODES),
      signals: signalList,
      createdAt: z.string(),
      comparison: z.object({
        outcome: z.enum(["pending", "mixed", "same", "different", "unsure"]),
        caught: signalList,
        missed: signalList,
      }),
      grown: signalList,
    })
    .nullable(),
});
export type JudgmentState = z.infer<typeof stateSchema>;

export async function getJudgmentState(claimId: string): Promise<JudgmentState> {
  await ensureProfile();
  const response = await fetch(`/api/claims/${claimId}/judgment`, { cache: "no-store" });
  if (!response.ok) throw new Error(`judgment ${response.status}`);
  return stateSchema.parse(await response.json());
}

// 저장했으면 true. 이미 남겼거나 결과가 나와서 못 남기면 false.
export async function saveJudgment(claimId: string, input: JudgmentInput): Promise<boolean> {
  await ensureProfile();
  const response = await fetch(`/api/claims/${claimId}/judgment`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (response.status === 409) return false;
  if (!response.ok) throw new Error(`judgment ${response.status}`);
  requestTitleCheck();
  return true;
}

export async function deleteAllJudgments(): Promise<number> {
  await ensureProfile();
  const response = await fetch("/api/my-data/judgments", { method: "DELETE" });
  if (!response.ok) throw new Error(`judgments ${response.status}`);
  return z.object({ deleted: z.number() }).parse(await response.json()).deleted;
}
