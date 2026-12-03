"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { ACCOUNT_CHANGED } from "@/lib/account";
import { EQUIPPED_TITLE, TITLES_CHANGED, type PublicTitle } from "@/lib/titles/client";
import { TIER_ACCENT, TitleEmblem } from "./titles/title-badge";
import {
  getHeaderLabel,
  getServerHeaderLabel,
  refreshHeaderLabel,
  setHeaderTitle,
  subscribeHeaderLabel,
} from "@/lib/account-store";

// 머리글 오른쪽: 로그인했으면 "닉네임님"(없으면 아이디, 누르면 프로필), 관리자면 관리자 바로가기
// 기억해 둔 이름을 바로 보여주고, 뒤에서 한 번 새로 확인한다.
export function HeaderAccount() {
  const pathname = usePathname();
  const state = useSyncExternalStore(subscribeHeaderLabel, getHeaderLabel, getServerHeaderLabel);

  useEffect(() => {
    refreshHeaderLabel();
    const refresh = () => {
      refreshHeaderLabel();
    };
    const onEquipped = (event: Event) => setHeaderTitle((event as CustomEvent<PublicTitle | null>).detail);
    const onVisible = () => {
      if (document.visibilityState === "visible") refreshHeaderLabel();
    };
    window.addEventListener(ACCOUNT_CHANGED, refresh);
    window.addEventListener(TITLES_CHANGED, refresh);
    window.addEventListener(EQUIPPED_TITLE, onEquipped);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener(ACCOUNT_CHANGED, refresh);
      window.removeEventListener(TITLES_CHANGED, refresh);
      window.removeEventListener(EQUIPPED_TITLE, onEquipped);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  if (state === undefined) return null;

  if (state) {
    // 관리자 칭호가 있으면 그걸 먼저 보여주고, 대표 칭호도 있으면 "+1"로 줄인다 (자리가 좁아서)
    const shown = state.adminTitle ?? state.title ?? null;
    const more = !!state.adminTitle && !!state.title;
    return (
      <>
        {state.admin && (
          <Link
            href="/admin"
            className="shrink-0 rounded-lg bg-slate-900 px-2 py-1 text-xs font-semibold whitespace-nowrap text-white active:bg-slate-700"
          >
            관리자
          </Link>
        )}
        {/* 이름표: 대표 칭호가 있으면 이름 위에 작은 줄로 보여준다 (가로 폭이 늘지 않게) */}
        <Link
          href="/app/profile"
          className={`flex min-w-0 max-w-[9.5rem] items-center gap-1.5 rounded-lg bg-blue-50 pr-1.5 pl-2 text-blue-700 outline-none focus-visible:ring-2 focus-visible:ring-blue-400 active:bg-blue-100 ${
            shown ? "py-0.5" : "py-1 pl-2.5"
          }`}
        >
          {shown && <TitleEmblem tier={shown.tier} name={shown.name} size={20} />}
          <span className="flex min-w-0 flex-col">
            {shown && (
              <span className="flex min-w-0 items-center gap-1 text-[10.5px] leading-[13px] font-bold">
                <span className="truncate" style={{ color: TIER_ACCENT[shown.tier] }}>
                  {shown.name}
                </span>
                {more && <span className="shrink-0 rounded bg-blue-100 px-1 text-[9.5px] text-blue-700">+1</span>}
              </span>
            )}
            <span className="truncate text-[13px] leading-[17px] font-semibold">{state.name}님</span>
          </span>
          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0 text-blue-400" aria-hidden>
            <path d="M6 3.5L10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      </>
    );
  }

  if (pathname === "/app/login" || pathname === "/app/signup") return null;
  return (
    <Link href="/app/login" className="rounded-lg px-2.5 py-1.5 text-[14px] font-semibold text-slate-600 active:bg-slate-100">
      로그인
    </Link>
  );
}
