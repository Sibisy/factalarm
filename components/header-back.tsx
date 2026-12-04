"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

// 아래 메뉴(탭) 첫 화면. 여기서는 로고를, 나머지 화면에서는 "이전" 버튼을 머리글 왼쪽에 둔다.
const TAB_ROOTS = new Set([
  "/app",
  "/app/school",
  "/app/ranking",
  "/app/settings",
]);

// 앱 안에서 온 기록이 없을 때(링크로 바로 들어왔거나 새로고침) 갈 곳
function parentOf(pathname: string): string {
  if (
    pathname.startsWith("/app/settings/") ||
    pathname.startsWith("/app/my-data")
  )
    return "/app/settings";
  if (pathname.startsWith("/app/league")) return "/app/ranking";
  if (pathname.startsWith("/app/titles")) return "/app/profile";
  if (pathname.startsWith("/app/join")) return "/app/school";
  return "/app";
}

// 머리글 왼쪽: 탭 첫 화면이면 로고, 아니면 이전 버튼
export function HeaderBack({ logo }: { logo: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  // 이 앱 안에서 화면을 옮긴 횟수. 0이면 뒤로 가기가 앱 밖(인스타 등)으로 나가므로 위 화면으로 보낸다.
  const moves = useRef(-1);
  useEffect(() => {
    moves.current += 1;
  }, [pathname]);

  if (TAB_ROOTS.has(pathname))
    return <div className="fa-logo-head @5xl:invisible">{logo}</div>;

  function goBack() {
    if (moves.current > 0) router.back();
    else router.push(parentOf(pathname));
  }

  return (
    <button
      type="button"
      onClick={goBack}
      className="-ml-2 flex h-10 items-center gap-1 rounded-lg pr-3 pl-1.5 text-[15px] font-semibold text-slate-700 hover:bg-slate-100 active:bg-slate-100"
    >
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        className="h-6 w-6"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M15 5l-7 7 7 7" />
      </svg>
      이전
    </button>
  );
}
