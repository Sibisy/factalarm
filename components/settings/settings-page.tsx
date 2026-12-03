import Link from "next/link";
import type { ReactNode } from "react";

// 설정 안쪽 화면(2단계)의 틀: 뒤로 가기 + 제목 + 한 줄 설명
export function SettingsSubpage({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/app/settings"
          className="-ml-1 inline-flex items-center lg:hidden gap-0.5 rounded-lg px-1 py-1 text-[14px] font-semibold text-slate-500 active:bg-slate-100"
        >
          <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 6l-6 6 6 6" />
          </svg>
          설정
        </Link>
        <h1 className="type-h1 mt-2 text-slate-900 lg:mt-0">{title}</h1>
        {description && <p className="mt-1 text-[14px] text-slate-600">{description}</p>}
      </div>
      {children}
    </div>
  );
}
