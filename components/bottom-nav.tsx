"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/", label: "내 기록" },
  { href: "/school", label: "우리 학교" },
  { href: "/ranking", label: "랭킹" },
  { href: "/settings", label: "설정" },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="sticky bottom-0 z-30 grid grid-cols-4 border-t border-slate-100 bg-white">
      {items.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          className={`py-4 text-center text-[13px] font-semibold ${
            pathname === href ? "text-slate-900" : "text-slate-500"
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
