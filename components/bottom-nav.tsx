"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/", label: "내 기록" },
  { href: "/school", label: "우리 학교" },
  { href: "/settings", label: "설정" },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="sticky bottom-0 grid grid-cols-3 border-t border-slate-200 bg-white">
      {items.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          className={`py-4 text-center font-semibold ${
            pathname === href ? "text-blue-600" : "text-slate-500"
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
