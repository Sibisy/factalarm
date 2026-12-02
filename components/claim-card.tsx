import { PrivateText } from "./privacy/private-text";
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
    <Link href={`/claims/${id}`} className="flex items-center gap-3 py-4 active:opacity-70">
      <div className="min-w-0 flex-1">
        <p className="text-[16px] leading-snug font-semibold">
          <PrivateText>{text}</PrivateText>
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <StageBadge stage={stage} />
          <span className="text-[13px] text-slate-500">{formatDate(updatedAt)}</span>
        </div>
      </div>
      <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-slate-300">
        <path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </Link>
  );
}
