import { STAGE_LABELS, type Stage } from "./stage-labels";

const REFUTED_STAGES: Stage[] = ["REFUTED_SINGLE", "REFUTED_MULTI", "OFFICIAL_REFUTED"];
const SUPPORTED_STAGES: Stage[] = ["SUPPORTED_SINGLE", "SUPPORTED_MULTI", "OFFICIAL_CONFIRMED"];

export const WEEK_NOTICE_MESSAGE =
  "1주일이 지났지만 아직 검증되지 않았어요. 계속 지켜보고 있을게요.";

function isReversal(from: Stage, to: Stage): boolean {
  const opposes = (decided: Stage[], opposite: Stage[]) =>
    decided.includes(from) && (opposite.includes(to) || to === "MIXED");
  return opposes(REFUTED_STAGES, SUPPORTED_STAGES) || opposes(SUPPORTED_STAGES, REFUTED_STAGES);
}

function plainLabel(stage: Stage): string {
  return STAGE_LABELS[stage].label.replace(/^\S+\s/, "");
}

export function getCheckNotification(from: Stage, to: Stage, hasCorrection: boolean) {
  if (from !== to && isReversal(from, to)) {
    return "이전 판단과 다른 새 보도가 나왔어요. 다시 확인해 보세요";
  }
  if (hasCorrection) return "체크한 게시물과 관련된 정정보도가 나왔어요";
  if (from !== to) return `체크한 게시물에 새 소식이 있어요: ${plainLabel(to)}`;
  return null;
}
