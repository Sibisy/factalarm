import type { ReactNode } from "react";

// 관리자 화면은 학생 앱 틀(머리글·아래 메뉴) 없이 넓게 쓴다.
export default function AdminLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-dvh bg-slate-50 text-slate-900">{children}</div>;
}
