import type { ReactNode } from "react";

// 설정 안쪽 화면(2단계)의 틀: 제목 + 한 줄 설명 (뒤로 가기는 머리글의 이전 버튼)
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
        <h1 className="type-h1 text-slate-900">{title}</h1>
        {description && <p className="mt-1 text-[14px] text-slate-600">{description}</p>}
      </div>
      {children}
    </div>
  );
}
