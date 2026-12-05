"use client";

import type { ReactNode } from "react";
import { flushSync } from "react-dom";
import { useSyncExternalStore } from "react";

// 컴퓨터 ↔ 폰 비율 바꾸기 (시연용, docs/DESIGN.md "비율 바꾸기").
// 앱 배치는 창 너비가 아니라 이 틀(@container)의 너비로 정해진다. 그래서 틀만 폰 폭으로 줄이면
// 컴퓨터에서도 폰 모습이 된다. 바꿀 때는 View Transitions로 판들이 제자리로 날아가게(모핑) 한다.
// 버튼은 실제 창이 넓을 때(lg)만 보인다. 진짜 폰에서는 안 보인다.

type Mode = "wide" | "phone";
const KEY = "fa-view-mode";
const EVENT = "fa-view-mode";

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}
function getMode(): Mode {
  return sessionStorage.getItem(KEY) === "phone" ? "phone" : "wide";
}
function setMode(mode: Mode) {
  sessionStorage.setItem(KEY, mode);
  window.dispatchEvent(new Event(EVENT));
}

export function ViewFrame({ children }: { children: ReactNode }) {
  const mode = useSyncExternalStore(subscribe, getMode, () => "wide" as Mode);
  const phone = mode === "phone";

  function toggle() {
    const next: Mode = phone ? "wide" : "phone";
    const apply = () => flushSync(() => setMode(next));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || reduce) {
      apply();
      return;
    }
    // 위에서부터 보이게 맞춘 뒤 바꾼다 (모핑이 화면 안에서 보이도록)
    window.scrollTo({ top: 0 });
    document.documentElement.classList.add("fa-morphing");
    const transition = document.startViewTransition(apply);
    transition.finished.finally(() => document.documentElement.classList.remove("fa-morphing"));
  }

  return (
    <>
      <div
        data-view={mode}
        className={`fa-frame @container mx-auto w-full ${
          phone ? "max-w-md lg:my-6 lg:shadow-2xl lg:ring-1 lg:ring-slate-300" : ""
        }`}
      >
        {children}
      </div>
      <button
        type="button"
        onClick={toggle}
        className="fa-view-toggle fixed right-6 bottom-6 z-30 hidden h-11 items-center gap-2 rounded-full bg-slate-900 pr-4 pl-3.5 text-[14px] font-semibold text-white shadow-lg hover:bg-slate-800 lg:flex"
      >
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.9}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {phone ? (
            // 모니터
            <>
              <rect x="3" y="4" width="18" height="12" rx="2" />
              <path d="M8 20h8M12 16v4" />
            </>
          ) : (
            // 폰
            <>
              <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
              <path d="M11 18.5h2" />
            </>
          )}
        </svg>
        {phone ? "컴퓨터 비율로 보기" : "핸드폰 비율로 보기"}
      </button>
    </>
  );
}
