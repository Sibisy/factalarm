import { REFUTED_STAGES, SUPPORTED_STAGES } from "./stage";
import { getStageText, type Stage } from "./stage-labels";

export const WEEK_NOTICE_MESSAGE = "일주일 지났는데 아직 확인된 게 없어요. 계속 찾아볼게요.";

// 결과가 나왔을 때, 내 판단을 남긴 사람에게만 덧붙인다 (docs/JUDGMENT.md)
export const JUDGED_NOTE = "내 판단과 비교해 보세요.";

const REVERSAL_MESSAGE = "전이랑 반대되는 기사가 나왔어요.";
const CORRECTION_MESSAGE = "등록한 소문에 정정보도가 나왔어요.";

function isReversal(from: Stage, to: Stage): boolean {
  const opposes = (decided: Stage[], opposite: Stage[]) =>
    decided.includes(from) && (opposite.includes(to) || to === "MIXED");
  return opposes(REFUTED_STAGES, SUPPORTED_STAGES) || opposes(SUPPORTED_STAGES, REFUTED_STAGES);
}

export function getCheckNotification(from: Stage, to: Stage, hasCorrection: boolean) {
  if (from !== to && isReversal(from, to)) return REVERSAL_MESSAGE;
  if (hasCorrection) return CORRECTION_MESSAGE;
  if (from !== to) return `등록한 소문에 새 소식이 있어요. 지금은 ${getStageText(to)}`;
  return null;
}
