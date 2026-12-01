"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ACCOUNT_CHANGED, getUsername } from "@/lib/account";

// 머리글 오른쪽: 로그인 안 했으면 "로그인", 했으면 아무것도 보이지 않는다.
export function HeaderAccount() {
  const pathname = usePathname();
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);

  useEffect(() => {
    const load = () =>
      getUsername()
        .then((name) => setLoggedIn(name !== null))
        .catch(() => setLoggedIn(null));
    load();
    window.addEventListener(ACCOUNT_CHANGED, load);
    return () => window.removeEventListener(ACCOUNT_CHANGED, load);
  }, []);

  if (loggedIn !== false || pathname === "/login" || pathname === "/signup") return null;

  return (
    <Link href="/login" className="rounded-lg px-2.5 py-1.5 text-[14px] font-semibold text-slate-600 active:bg-slate-100">
      로그인
    </Link>
  );
}
