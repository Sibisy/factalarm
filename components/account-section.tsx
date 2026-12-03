"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getUsername, logOut } from "@/lib/account";
import { SkeletonCard } from "./skeleton";

// 설정 화면 맨 위: 로그인 상태와 로그인·회원가입·로그아웃
export function AccountSection() {
  const router = useRouter();
  const [username, setUsername] = useState<string | null | undefined>(undefined);
  const [working, setWorking] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getUsername()
      .then(setUsername)
      .catch(() => setUsername(null));
  }, []);

  async function handleLogout() {
    setWorking(true);
    setFailed(false);
    const result = await logOut().catch(() => "failed" as const);
    if (result === "ok") {
      setUsername(null);
      router.refresh();
    } else {
      setFailed(true);
    }
    setWorking(false);
  }

  if (username === undefined) return <SkeletonCard lines={1} button />;

  if (!username) {
    return (
      <section className="rounded-2xl bg-slate-100 px-5 py-5">
        <p className="text-[17px] font-bold">로그인하고 기록 지키기</p>
        <p className="mt-1 text-[14px] text-slate-600">
          폰을 바꾸거나 다른 폰에서도 내 기록을 그대로 볼 수 있어요.
        </p>
        <div className="mt-4 flex gap-2">
          <Link
            href="/app/login"
            className="flex h-12 flex-1 items-center justify-center rounded-xl bg-blue-700 text-[15px] font-semibold text-white"
          >
            로그인
          </Link>
          <Link
            href="/app/signup"
            className="flex h-12 flex-1 items-center justify-center rounded-xl bg-white text-[15px] font-semibold text-slate-700"
          >
            회원가입
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="flex items-center justify-between gap-3 rounded-2xl bg-slate-100 px-5 py-4">
      <div>
        <p className="text-[13px] text-slate-600">로그인한 아이디</p>
        <Link href="/app/profile" className="text-[17px] font-bold">
          {username}님 <span className="text-slate-500">›</span>
        </Link>
        {failed && <p className="mt-1 text-[13px] text-red-500">로그아웃이 안 됐어요.</p>}
      </div>
      <button
        type="button"
        onClick={handleLogout}
        disabled={working}
        className="h-10 shrink-0 rounded-xl bg-white px-4 text-[14px] font-semibold text-slate-700 disabled:opacity-50"
      >
        로그아웃
      </button>
    </section>
  );
}
