import { STAGE_LABELS, type Stage } from "@/lib/stage-labels";

export function StageBadge({ stage }: { stage: Stage }) {
  const { label, color } = STAGE_LABELS[stage];
  return (
    <span className={`inline-block rounded-full px-3 py-1 text-sm font-semibold ${color}`}>
      {label}
    </span>
  );
}
