import { z } from "zod";
import { SIGNAL_CODES, type SignalCode } from "./correction";
import type { Stage } from "./stage-labels";

// 내 판단 먼저 남기기 (순수 함수). 설계는 docs/JUDGMENT.md

export const VERDICT_CODES = ["true", "false", "unsure"] as const;
export type VerdictCode = (typeof VERDICT_CODES)[number];
export const VERDICT_LABELS: Record<VerdictCode, string> = {
  true: "사실 같아",
  false: "가짜 같아",
  unsure: "모르겠어",
};

export const MAX_JUDGMENT_SIGNALS = SIGNAL_CODES.length;

export const judgmentInputSchema = z.object({
  verdict: z.enum(VERDICT_CODES),
  signals: z
    .array(z.enum(SIGNAL_CODES))
    .max(MAX_JUDGMENT_SIGNALS)
    .transform((list) => [...new Set(list)]),
});
export type JudgmentInput = z.infer<typeof judgmentInputSchema>;

// 결과가 나오기 전에만 남길 수 있다
const OPEN_STAGES: ReadonlySet<Stage> = new Set(["CHECKING", "RELATED_ONLY"]);
export function canJudge(stage: Stage): boolean {
  return OPEN_STAGES.has(stage);
}

// 결과 방향. 앱이 "거짓"이라고 단정하지 않도록 단계 이름만 쓰고, 방향은 대조에만 쓴다.
const REFUTE_STAGES: ReadonlySet<Stage> = new Set(["REFUTED_SINGLE", "REFUTED_MULTI", "OFFICIAL_REFUTED"]);
const SUPPORT_STAGES: ReadonlySet<Stage> = new Set(["SUPPORTED_SINGLE", "SUPPORTED_MULTI", "OFFICIAL_CONFIRMED"]);

// pending: 아직 결과 전, mixed: 보도가 엇갈려 대조 못 함,
// same/different: 내 판단과 결과가 같은/다른 방향, unsure: 내가 모르겠어를 골랐음
export type Outcome = "pending" | "mixed" | "same" | "different" | "unsure";

export function hasResult(stage: Stage): boolean {
  return REFUTE_STAGES.has(stage) || SUPPORT_STAGES.has(stage) || stage === "MIXED";
}

export type Comparison = {
  outcome: Outcome;
  // 바로잡기 카드의 특징과 맞춘 것 (카드가 없으면 둘 다 빈 배열)
  caught: SignalCode[];
  missed: SignalCode[];
};

export function compareJudgment(
  judgment: { verdict: VerdictCode; signals: readonly SignalCode[] },
  stage: Stage,
  resultSignals: readonly SignalCode[] | null,
): Comparison {
  const outcome = getOutcome(judgment.verdict, stage);
  if (outcome === "pending" || !resultSignals) return { outcome, caught: [], missed: [] };
  const mine = new Set(judgment.signals);
  return {
    outcome,
    caught: resultSignals.filter((s) => mine.has(s)),
    missed: resultSignals.filter((s) => !mine.has(s)),
  };
}

function getOutcome(verdict: VerdictCode, stage: Stage): Outcome {
  if (!hasResult(stage)) return "pending";
  if (stage === "MIXED") return "mixed";
  if (verdict === "unsure") return "unsure";
  const refuted = REFUTE_STAGES.has(stage);
  return (verdict === "false") === refuted ? "same" : "different";
}

// 지난번(더 먼저 남긴 판단들)에 놓친 특징을 이번에 잡았으면 알려준다
export function grownSignals(caughtNow: readonly SignalCode[], missedBefore: readonly SignalCode[]): SignalCode[] {
  const before = new Set(missedBefore);
  return caughtNow.filter((s) => before.has(s));
}

// 칭호용: 결과와 같은 방향이었던 판단 수
export function countSameDirection(items: { verdict: VerdictCode; stage: Stage }[]): number {
  return items.filter(({ verdict, stage }) => getOutcome(verdict, stage) === "same").length;
}
