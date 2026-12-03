"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ACCOUNT_CHANGED, getAccountInfo, logOut, type AccountInfo } from "@/lib/account";
import { formatDate } from "@/lib/format";
import { ProfileForm } from "./profile-form";
import { SchoolSection } from "./school-section";
import { ProfileTitles } from "./titles/profile-titles";

export function ProfileView() {
  const router = useRouter();
  const [account, setAccount] = useState<AccountInfo | null | undefined>(undefined);
  const [working, setWorking] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const load = () =>
      getAccountInfo()
        .then(setAccount)
        .catch(() => setAccount(null));
    load();
    // 닉네임을 바꾸면 위 이름도 바로 바뀌게 한다.
    window.addEventListener(ACCOUNT_CHANGED, load);
    return () => window.removeEventListener(ACCOUNT_CHANGED, load);
  }, []);

  async function handleLogout() {
    setWorking(true);
    setFailed(false);
    const result = await logOut().catch(() => "failed" as const);
    if (result === "ok") {
      router.replace("/");
      router.refresh();
      return;
    }
    setFailed(true);
    setWorking(false);
  }

  if (account === undefined) return null;

  if (!account) {
    return (
      <div className="pt-4">
        <h1 className="text-[26px] leading-snug font-bold">로그인이 필요해요</h1>
        <p className="mt-2 text-[15px] text-slate-600">로그인하면 내 프로필과 기록을 볼 수 있어요</p>
        <div className="mt-8 flex gap-2">
          <Link
            href="/login"
            className="flex h-14 flex-1 items-center justify-center rounded-2xl bg-blue-700 text-[17px] font-semibold text-white"
          >
            로그인
          </Link>
          <Link
            href="/signup"
            className="flex h-14 flex-1 items-center justify-center rounded-2xl bg-slate-100 text-[17px] font-semibold text-slate-700"
          >
            회원가입
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section className="flex items-center gap-4 pt-2">
        <div
          aria-hidden
          className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[26px] font-bold text-blue-700"
        >
          {(account.nickname || account.username).slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-[22px] font-bold">{account.nickname || account.username}님</h1>
          <p className="truncate text-[14px] text-slate-600">
            아이디 {account.username} · {formatDate(account.joinedAt)} 가입
          </p>
        </div>
      </section>

      <ProfileTitles />

      <section className="grid grid-cols-2 gap-2">
        <Link href="/" className="rounded-2xl bg-slate-100 px-4 py-4 active:bg-slate-200">
          <p className="text-[13px] text-slate-600">궁금해한 소문</p>
          <p className="mt-1 text-[24px] font-bold">{account.followCount}</p>
        </Link>
        <div className="rounded-2xl bg-slate-100 px-4 py-4">
          <p className="text-[13px] text-slate-600">직접 등록한 소문</p>
          <p className="mt-1 text-[24px] font-bold">{account.createdCount}</p>
        </div>
      </section>

      <SchoolSection />

      <section>
        <h2 className="mb-3 text-xl font-bold">프로필 수정</h2>
        <ProfileForm />
      </section>

      <section className="space-y-2 border-t border-slate-100 pt-6">
        <Link
          href="/settings"
          className="flex h-12 items-center justify-between rounded-xl px-1 text-[15px] font-semibold text-slate-700"
        >
          알림·복구 코드 설정
          <span aria-hidden className="text-slate-500">›</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          disabled={working}
          className="h-12 w-full rounded-xl bg-slate-100 text-[15px] font-semibold text-slate-700 disabled:opacity-50"
        >
          {working ? "로그아웃하는 중" : "로그아웃"}
        </button>
        {failed && <p className="text-[13px] text-red-500">로그아웃이 안 됐어요. 다시 해 주세요.</p>}
        <p className="pt-2 text-[12px] leading-relaxed break-keep text-slate-500">
          로그아웃해도 기록은 계정에 남아요. 다시 로그인하면 그대로 볼 수 있어요.
        </p>
      </section>
    </div>
  );
}
