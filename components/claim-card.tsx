import Link from "next/link";
import { formatDate } from "@/lib/format";
import type { Stage } from "@/lib/stage-labels";
import { PrivateText } from "./privacy/private-text";
import { StageIcon } from "./stage-icon";

// 소문 목록 한 줄: 왼쪽 단계 아이콘, 가운데 소문 문장과 날짜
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
    <Link href={`/app/claims/${id}`} className="flex items-center gap-3.5 py-3.5 active:opacity-70">
      <StageIcon stage={stage} />
      <div className="min-w-0 flex-1">
        <p className="type-h3 truncate text-slate-900">
          <PrivateText>{text}</PrivateText>
        </p>
        <p className="mt-0.5 text-[12px] text-slate-400">{formatDate(updatedAt)}</p>
      </div>
      <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-slate-300">
        <path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </Link>
  );
}
