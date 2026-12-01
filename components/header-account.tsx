"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ACCOUNT_CHANGED, getAccountLabel, isAdmin } from "@/lib/account";

type State = { name: string; admin: boolean } | null | undefined;

// 머리글 오른쪽: 로그인했으면 "닉네임님"(없으면 아이디, 누르면 프로필), 관리자면 관리자 바로가기
export function HeaderAccount() {
  const pathname = usePathname();
  const [state, setState] = useState<State>(undefined);

  useEffect(() => {
    const load = async () => {
      try {
        const label = await getAccountLabel();
        setState(label ? { name: label.name, admin: await isAdmin().catch(() => false) } : null);
      } catch {
        setState(undefined);
      }
    };
    load();
    window.addEventListener(ACCOUNT_CHANGED, load);
    return () => window.removeEventListener(ACCOUNT_CHANGED, load);
  }, [pathname]);

  if (state === undefined) return null;

  if (state) {
    return (
      <>
        {state.admin && (
          <Link
            href="/admin"
            className="rounded-lg bg-slate-900 px-2 py-1 text-xs font-semibold text-white active:bg-slate-700"
          >
            관리자
          </Link>
        )}
        <Link
          href="/profile"
          className="flex max-w-[8.5rem] items-center gap-1 rounded-lg bg-blue-50 py-1 pr-1.5 pl-2.5 text-[13px] font-semibold text-blue-700 active:bg-blue-100"
        >
          <span className="truncate">{state.name}님</span>
          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0 text-blue-400" aria-hidden>
            <path d="M6 3.5L10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      </>
    );
  }

  if (pathname === "/login" || pathname === "/signup") return null;
  return (
    <Link href="/login" className="rounded-lg px-2.5 py-1.5 text-[14px] font-semibold text-slate-600 active:bg-slate-100">
      로그인
    </Link>
  );
}
