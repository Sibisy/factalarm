import { countIndependentSources, type SourceArticle } from "./clusters";
import type { Stage } from "./stage-labels";

const MIN_CONFIDENCE = 0.7;

export const REFUTED_STAGES: Stage[] = ["REFUTED_SINGLE", "REFUTED_MULTI", "OFFICIAL_REFUTED"];
export const SUPPORTED_STAGES: Stage[] = [
  "SUPPORTED_SINGLE",
  "SUPPORTED_MULTI",
  "OFFICIAL_CONFIRMED",
];

export function needsCorrectionCard(stage: Stage): boolean {
  return REFUTED_STAGES.includes(stage) || stage === "MIXED";
}

export type Relation = "refutes" | "supports" | "unrelated" | "mentions_only";
export type SourceTier = "OFFICIAL" | "FACTCHECK" | "PRESS";
export type Evidence = "refutes" | "supports" | "pending" | "ignored";

export type Judgment = SourceArticle & {
  relation: Relation;
  confidence: number;
  isOfficialStatement: boolean;
  sourceTier: SourceTier;
};

export function classifyEvidence({ relation, confidence }: Judgment): Evidence {
  if (relation === "unrelated") return "ignored";
  if (relation === "mentions_only" || confidence < MIN_CONFIDENCE) return "pending";
  return relation;
}

type SubmittedJudgment = {
  relation: Relation;
  is_correction_notice: boolean;
  is_official_statement: boolean;
};

// 누구나 페이지를 만들어 낼 수 있으므로, 학생이 낸 기사의 판정은 믿지 않고 판단 보류로 둔다.
export function holdSubmittedJudgment<T extends SubmittedJudgment>(judgment: T): T {
  return {
    ...judgment,
    relation: judgment.relation === "unrelated" ? "unrelated" : "mentions_only",
    is_correction_notice: false,
    is_official_statement: false,
  };
}

function isOfficial({ isOfficialStatement, sourceTier }: Judgment): boolean {
  return isOfficialStatement || sourceTier === "OFFICIAL";
}

export function computeStage(judgments: Judgment[]): Stage {
  const withEvidence = (evidence: Evidence) =>
    judgments.filter((judgment) => classifyEvidence(judgment) === evidence);

  const refuting = withEvidence("refutes");
  const supporting = withEvidence("supports");
  const officialRefutes = refuting.some(isOfficial);
  const officialSupports = supporting.some(isOfficial);

  if (officialRefutes && !officialSupports) return "OFFICIAL_REFUTED";
  if (officialSupports && !officialRefutes) return "OFFICIAL_CONFIRMED";
  if (refuting.length > 0 && supporting.length > 0) return "MIXED";

  if (refuting.length > 0) {
    return countIndependentSources(refuting) >= 2 ? "REFUTED_MULTI" : "REFUTED_SINGLE";
  }
  if (supporting.length > 0) {
    return countIndependentSources(supporting) >= 2 ? "SUPPORTED_MULTI" : "SUPPORTED_SINGLE";
  }
  return withEvidence("pending").length > 0 ? "RELATED_ONLY" : "CHECKING";
}

// 공식 발표 단계인데 반대 보도가 있으면 화면에 함께 알려준다.
export function hasOpposingReports(stage: Stage, judgments: Judgment[]): boolean {
  const opposite =
    stage === "OFFICIAL_REFUTED" ? "supports" : stage === "OFFICIAL_CONFIRMED" ? "refutes" : null;
  return judgments.some((judgment) => classifyEvidence(judgment) === opposite);
}
