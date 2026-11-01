import { REFUTED_STAGES } from "./stage";
import type { Stage } from "./stage-labels";

const UNDECIDED_STAGES: Stage[] = ["CHECKING", "RELATED_ONLY"];

// 판정이 난 게시물 중 반박된 비율. 판정 난 것이 없으면 null이다.
export function getRefutedPercent(stages: Stage[]): number | null {
  const decided = stages.filter((stage) => !UNDECIDED_STAGES.includes(stage));
  if (decided.length === 0) return null;

  const refuted = decided.filter((stage) => REFUTED_STAGES.includes(stage));
  return Math.round((refuted.length / decided.length) * 100);
}
