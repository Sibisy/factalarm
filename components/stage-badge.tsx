import { getStageText, STAGE_LABELS, type Stage } from "@/lib/stage-labels";

// size="sm": 목록 카드에서 제목보다 눈에 덜 띄게 작게
export function StageBadge({ stage, size = "md" }: { stage: Stage; size?: "sm" | "md" }) {
  const { color } = STAGE_LABELS[stage];
  return (
    <span
      className={`inline-block rounded ${size === "sm" ? "px-1.5 py-px text-[11.5px] font-semibold" : "rounded-md px-2 py-0.5 text-[13px] font-bold"} ${color}`}
    >
      {getStageText(stage)}
    </span>
  );
}
