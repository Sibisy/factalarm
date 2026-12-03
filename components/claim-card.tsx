import Link from "next/link";
import type { ReactNode } from "react";
import { formatDate } from "@/lib/format";
import type { Stage } from "@/lib/stage-labels";
import { PrivateText } from "./privacy/private-text";
import { StageIcon } from "./stage-icon";

// 소문 목록 한 줄. 앱의 모든 게시물 목록은 이 모양 하나만 쓴다 (docs/DESIGN.md "게시물 목록").
// [순위] [단계 아이콘] 소문 문장 / 작은 설명   [오른쪽 값 또는 >]
// 목록은 <ul className="divide-y ..."> 안에 넣는다. 줄마다 카드 테두리를 두지 않는다.
export function ClaimCard({
  id,
  text,
  stage,
  updatedAt,
  meta,
  rank,
  trailing,
  tone = "light",
}: {
  id: string;
  text: string;
  stage: Stage;
  updatedAt?: string;
  // 날짜 대신 보여줄 작은 설명 (예: "이번 주 2명 궁금해함")
  meta?: string;
  rank?: number;
  // 오른쪽 끝 값 (예: "+2명"). 없으면 > 화살표
  trailing?: ReactNode;
  tone?: "light" | "dark";
}) {
  const dark = tone === "dark";
  const sub = meta ?? (updatedAt ? formatDate(updatedAt) : null);
  return (
    <Link href={`/app/claims/${id}`} className="flex items-center gap-3.5 py-3.5 active:opacity-70">
      {rank !== undefined && (
        <span
          className={`w-5 shrink-0 text-center text-[16px] font-black tabular-nums ${dark ? "text-blue-300" : "text-slate-900"}`}
        >
          {rank}
        </span>
      )}
      <StageIcon stage={stage} tone={tone} />
      <div className="min-w-0 flex-1">
        <p className={`type-h3 truncate ${dark ? "text-white" : "text-slate-900"}`}>
          <PrivateText>{text}</PrivateText>
        </p>
        {sub && <p className={`mt-0.5 text-[12px] ${dark ? "text-slate-400" : "text-slate-500"}`}>{sub}</p>}
      </div>
      {trailing ?? (
        <svg aria-hidden viewBox="0 0 24 24" className={`h-5 w-5 shrink-0 ${dark ? "text-slate-600" : "text-slate-300"}`}>
          <path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}
    </Link>
  );
}
