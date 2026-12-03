"use client";

import Link from "next/link";

export function AlreadyLoggedIn({ username }: { username: string }) {
  return (
    <div className="pt-4">
      <h1 className="text-[26px] leading-snug font-bold">
        {username}님으로
        <br />
        로그인돼 있어요
      </h1>
      <p className="mt-2 text-[15px] text-slate-600">다른 아이디로 바꾸려면 설정에서 로그아웃해 주세요.</p>
      <Link
        href="/settings"
        className="mt-8 flex h-14 items-center justify-center rounded-2xl bg-slate-100 text-[17px] font-semibold text-slate-700"
      >
        설정으로 가기
      </Link>
    </div>
  );
}
