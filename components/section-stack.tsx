import type { ReactNode } from "react";

// 섹션 여러 개를 흰 판으로 쌓고, 사이는 회색 틈으로 나눈다 (뉴스 앱 방식, docs/DESIGN.md "간격").
// 바로 아래 자식 하나가 판 하나가 된다. 화면 가장자리(px-5)까지 넓힌다.
export function SectionStack({ children }: { children: ReactNode }) {
  return (
    <div className="-mx-5 flex flex-col gap-2 bg-slate-100 [&>*]:bg-white [&>*]:px-5 [&>*]:py-6">{children}</div>
  );
}
