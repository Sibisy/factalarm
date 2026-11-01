import Link from "next/link";
import { formatDate } from "@/lib/format";
import type { Stage } from "@/lib/stage-labels";
import { StageBadge } from "./stage-badge";

export function ClaimCard({
  id,
  text,
  stage,
  updatedAt,
}: {
  id: string;
  text: string;
  stage: Stage;
  updatedAt: string;
}) {
  return (
    <Link
      href={`/claims/${id}`}
      className="block rounded-2xl border border-slate-200 px-4 py-4 active:bg-slate-50"
    >
      <p className="font-semibold">{text}</p>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <StageBadge stage={stage} />
        <span className="text-sm text-slate-500">업데이트 {formatDate(updatedAt)}</span>
      </div>
    </Link>
  );
}
