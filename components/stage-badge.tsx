import { getStageText, STAGE_LABELS, type Stage } from "@/lib/stage-labels";

export function StageBadge({ stage }: { stage: Stage }) {
  const { color } = STAGE_LABELS[stage];
  return (
    <span className={`inline-block rounded-md px-2 py-0.5 text-[13px] font-semibold ${color}`}>
      {getStageText(stage)}
    </span>
  );
}
