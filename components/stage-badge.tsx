import { getStageText, STAGE_LABELS, type Stage } from "@/lib/stage-labels";

// 신문에 찍은 도장처럼 보이는 단계 배지
export function StageBadge({ stage }: { stage: Stage }) {
  const { color } = STAGE_LABELS[stage];
  return (
    <span
      className={`inline-block border-2 border-current px-2 py-0.5 text-sm font-bold tracking-tight ${color}`}
    >
      {getStageText(stage)}
    </span>
  );
}
