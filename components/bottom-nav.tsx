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

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="sticky bottom-0 z-30 grid grid-cols-4 border-t border-slate-100 bg-white pb-[env(safe-area-inset-bottom)]">
      {items.map(({ href, label, icon }) => {
        // 설정 안쪽 화면(/app/settings/...)에서도 설정 탭이 켜져 있게 한다
        const active = href === "/app" ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex flex-col items-center gap-1 pt-2.5 pb-2 text-[12px] font-semibold active:opacity-70 ${
              active ? "text-blue-700" : "text-slate-400"
            }`}
          >
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              strokeWidth={active ? 2.1 : 1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {ICONS[icon]}
            </svg>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
