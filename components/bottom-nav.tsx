"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

// 아이콘은 모두 SVG 선 그림 (이모지 쓰지 않음)
const ICONS: Record<string, ReactNode> = {
  // 내 기록: 체크 표시가 있는 문서
  records: (
    <>
      <path d="M7 3h7l4 4v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" />
      <path d="M14 3v4h4" />
      <path d="M9 13.5l2 2 4-4" />
    </>
  ),
  // 우리 학교: 깃발이 있는 건물
  school: (
    <>
      <path d="M3 21h18" />
      <path d="M5 21V11l7-4 7 4v10" />
      <path d="M12 7V3l3 1.2-3 1.2" />
      <path d="M10 21v-5h4v5" />
    </>
  ),
  // 랭킹: 트로피
  ranking: (
    <>
      <path d="M8 4h8v5a4 4 0 0 1-8 0V4z" />
      <path d="M8 6H5v1.5A3 3 0 0 0 8 10.5" />
      <path d="M16 6h3v1.5a3 3 0 0 1-3 3" />
      <path d="M12 13v4" />
      <path d="M8.5 20.5h7l-.8-3.5H9.3z" />
    </>
  ),
  // 설정: 톱니바퀴
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </>
  ),
};

const items = [
  { href: "/app", label: "내 기록", icon: "records" },
  { href: "/app/school", label: "우리 학교", icon: "school" },
  { href: "/app/ranking", label: "랭킹", icon: "ranking" },
  { href: "/app/settings", label: "설정", icon: "settings" },
];

// 설정 안쪽 화면(/app/settings/...)에서도 설정 탭이 켜져 있게 한다
function isActive(pathname: string, href: string) {
  if (href === "/app") return pathname === href;
  // 내 정보(/app/my-data)는 설정 메뉴 안에 있다
  if (href === "/app/settings" && pathname.startsWith("/app/my-data"))
    return true;
  return pathname.startsWith(href);
}

function NavIcon({
  icon,
  active,
  className,
}: {
  icon: string;
  active: boolean;
  className: string;
}) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className={`fa-navicon fa-navicon-${icon} ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 2.1 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {ICONS[icon]}
    </svg>
  );
}

// 폰·패드 세로: 아래 메뉴. 넓은 화면(lg)에서는 숨기고 왼쪽 메뉴(SideNav)를 쓴다.
export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fa-nav sticky bottom-0 z-30 grid grid-cols-4 border-t border-slate-100 bg-white pb-[env(safe-area-inset-bottom)] @5xl:hidden">
      {items.map(({ href, label, icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex flex-col items-center gap-1 pt-2.5 pb-2 text-[12px] font-semibold active:opacity-70 ${
              active ? "text-blue-700" : "text-slate-400"
            }`}
          >
            <NavIcon icon={icon} active={active} className="h-6 w-6" />
            <span className={`fa-navlabel-${icon}`}>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

// 넓은 화면(lg, 1024px 이상)의 왼쪽 메뉴: 로고 + 메뉴 + 등록 버튼
export function SideNav({ logo }: { logo: ReactNode }) {
  const pathname = usePathname();

  return (
    <aside className="fa-nav sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-slate-200 bg-white px-4 py-5 @5xl:flex">
      <div className="fa-logo-side px-2">{logo}</div>
      <nav className="mt-8 space-y-1">
        {items.map(({ href, label, icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-semibold ${
                active
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <NavIcon icon={icon} active={active} className="h-5 w-5" />
              <span className={`fa-navlabel-${icon}`}>{label}</span>
            </Link>
          );
        })}
      </nav>
      <Link
        href="/app/new"
        className="fa-register mt-6 flex h-12 items-center justify-center gap-1.5 rounded-xl bg-blue-700 text-[15px] font-bold text-white hover:bg-blue-800"
      >
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          className="fa-register-plus h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.4}
          strokeLinecap="round"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
        궁금한 게시물 등록
      </Link>
    </aside>
  );
}
