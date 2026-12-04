import type { ReactNode } from "react";

// 섹션 여러 개를 흰 판으로 쌓고, 사이는 회색 틈으로 나눈다 (뉴스 앱 방식, docs/DESIGN.md "간격").
// 바로 아래 자식 하나가 판 하나가 된다. 화면 가장자리(px-5)까지 넓힌다.
// 넓은 화면(lg)에서는 회색 바탕 위 둥근 흰 판이 되고, className으로 칸(grid)을 나눌 수 있다.
// 판 여러 개를 한 칸에 묶으려면 <div className="panel-group">로 감싼다 (폰에서는 영향 없음). 판 모양은 globals.css .section-stack
export function SectionStack({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`section-stack -mx-5 flex flex-col gap-2 bg-slate-100 @5xl:mx-0 @5xl:gap-4 @5xl:bg-transparent ${className}`}
    >
      {children}
    </div>
  );
}
