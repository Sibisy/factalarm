"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { toCredentialEmail } from "@/lib/account-rules";
import { clearProfileCache } from "@/lib/auth";
import { createClient } from "@/lib/supabase/client";
import { PasswordField, SubmitButton, TextField } from "../account-fields";
import { AdminActions } from "./admin-actions";
import { AdminClaims } from "./admin-claims";
import { AdminDisputes } from "./admin-disputes";
import { AdminMembers } from "./admin-members";
import type { ClaimFilter, MemberFilter, NavTarget } from "./admin-nav";
import { AdminNotice } from "./admin-notice";
import { AdminStatsView } from "./admin-stats";

const TABS = [
  { key: "stats", label: "대시보드", description: "앱이 얼마나 쓰이고 있는지 한눈에 봐요." },
  { key: "disputes", label: "이의 제기", description: "학생들이 '이 판단이 이상해요'를 누른 내용이에요." },
  { key: "claims", label: "소문 관리", description: "부적절한 소문을 숨기거나, 지금 바로 다시 검색해요." },
  { key: "members", label: "회원", description: "가입한 회원 명단이에요. 아이디·닉네임·학교 코드만 보관해요." },
  { key: "notice", label: "공지", description: "홈 화면 맨 위에 보여줄 공지를 쓰고 내려요." },
  { key: "actions", label: "활동 기록", description: "관리자가 무엇을 했는지 모두 남겨요. 화면에서는 지울 수 없어요." },
] as const;

type Tab = (typeof TABS)[number]["key"];
type Me = { admin: boolean; username: string | null };

async function fetchMe(): Promise<Me> {
  const response = await fetch("/api/admin/me", { cache: "no-store" });
  return z.object({ admin: z.boolean(), username: z.string().nullable() }).parse(await response.json());
}

async function fetchOpenDisputes(): Promise<number> {
  const response = await fetch("/api/admin/stats", { cache: "no-store" });
  if (!response.ok) return 0;
  const parsed = z.object({ totals: z.object({ openDisputes: z.number() }) }).safeParse(await response.json());
  return parsed.success ? parsed.data.totals.openDisputes : 0;
}

export function AdminApp() {
  const [me, setMe] = useState<Me | null>(null);
  const [tab, setTab] = useState<Tab>("stats");
  const [openDisputes, setOpenDisputes] = useState(0);
  const [claimFilter, setClaimFilter] = useState<ClaimFilter | undefined>(undefined);
  const [memberFilter, setMemberFilter] = useState<MemberFilter | undefined>(undefined);

  // 메뉴를 직접 누르면 걸러보기 없이, 대시보드에서 누르면 걸러서 연다.
  function openTab(next: Tab) {
    setClaimFilter(undefined);
    setMemberFilter(undefined);
    setTab(next);
  }

  function navigate(target: NavTarget) {
    setClaimFilter(target.tab === "claims" ? target.filter : undefined);
    setMemberFilter(target.tab === "members" ? target.filter : undefined);
    setTab(target.tab);
    window.scrollTo({ top: 0 });
  }

  useEffect(() => {
    fetchMe()
      .then(setMe)
      .catch(() => setMe({ admin: false, username: null }));
  }, []);

  useEffect(() => {
    if (!me?.admin) return;
    fetchOpenDisputes().then(setOpenDisputes).catch(() => undefined);
  }, [me, tab]);

  async function handleLogout() {
    await createClient().auth.signOut();
    clearProfileCache();
    setMe({ admin: false, username: null });
  }

  if (!me) return null;
  if (!me.admin) return <AdminLogin onLoggedIn={setMe} />;

  const current = TABS.find(({ key }) => key === tab) ?? TABS[0];

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 bg-slate-900 text-white">
        <div className="flex h-14 items-center justify-between gap-3 px-4 md:px-6">
          <div className="flex items-center gap-2.5">
            <Image src="/icons/icon-192.png" alt="" width={28} height={28} className="rounded-lg" />
            <span className="text-[17px] font-bold">팩트알림</span>
            <span className="rounded-md bg-white/15 px-2 py-0.5 text-[12px] font-semibold">관리자</span>
          </div>
          <div className="flex items-center gap-2 text-[13px]">
            <Link href="/" className="hidden rounded-lg px-3 py-1.5 font-semibold text-slate-300 hover:bg-white/10 sm:block">
              앱으로 가기
            </Link>
            <span className="hidden text-slate-400 sm:inline">{me.username}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg bg-white/10 px-3 py-1.5 font-semibold hover:bg-white/20"
            >
              로그아웃
            </button>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2 md:hidden" aria-label="관리자 메뉴">
          {TABS.map(({ key, label }) => (
            <TabButton key={key} active={tab === key} onClick={() => openTab(key)} dark badge={key === "disputes" ? openDisputes : 0}>
              {label}
            </TabButton>
          ))}
        </nav>
      </header>

      <div className="flex flex-1">
        <aside className="hidden w-56 shrink-0 border-r border-slate-200 bg-white md:block">
          <nav className="sticky top-14 space-y-1 p-3" aria-label="관리자 메뉴">
            {TABS.map(({ key, label }) => (
              <TabButton key={key} active={tab === key} onClick={() => openTab(key)} badge={key === "disputes" ? openDisputes : 0}>
                {label}
              </TabButton>
            ))}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-6 md:px-8">
          <div className="mx-auto max-w-6xl">
            <h1 className="text-[24px] font-bold">{current.label}</h1>
            <p className="mt-1 mb-6 text-[14px] text-slate-500">{current.description}</p>
            {tab === "stats" && <AdminStatsView onNavigate={navigate} />}
            {tab === "disputes" && <AdminDisputes />}
            {tab === "claims" && (
              <AdminClaims
                key={claimFilter?.label ?? "all"}
                filter={claimFilter}
                onClearFilter={() => setClaimFilter(undefined)}
              />
            )}
            {tab === "members" && (
              <AdminMembers filter={memberFilter} onClearFilter={() => setMemberFilter(undefined)} />
            )}
            {tab === "notice" && <AdminNotice />}
            {tab === "actions" && <AdminActions />}
          </div>
        </main>
      </div>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  badge,
  dark,
  children,
}: {
  active: boolean;
  onClick: () => void;
  badge: number;
  dark?: boolean;
  children: string;
}) {
  const color = dark
    ? active
      ? "bg-white text-slate-900"
      : "text-slate-300 hover:bg-white/10"
    : active
      ? "bg-slate-900 text-white"
      : "text-slate-600 hover:bg-slate-100";
  return (
    <button
      type="button"
      aria-current={active ? "page" : undefined}
      onClick={onClick}
      className={`flex h-10 shrink-0 items-center justify-between gap-2 rounded-lg px-3 text-[14px] font-semibold md:w-full ${color}`}
    >
      {children}
      {badge > 0 && (
        <span className="rounded-full bg-red-500 px-1.5 text-[11px] leading-5 font-bold text-white">{badge}</span>
      )}
    </button>
  );
}

function AdminLogin({ onLoggedIn }: { onLoggedIn: (me: Me) => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setWorking(true);
    setError(null);
    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: toCredentialEmail(username),
      password,
    });
    if (signInError) {
      setError("아이디나 비밀번호가 맞지 않아요.");
      setWorking(false);
      return;
    }

    clearProfileCache();
    const me = await fetchMe().catch(() => ({ admin: false, username: null }));
    if (!me.admin) {
      await supabase.auth.signOut();
      setError("관리자 계정이 아니에요.");
      setWorking(false);
      return;
    }
    onLoggedIn(me);
  }

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-slate-950 px-4 py-16">
      <LoginBackdrop />
      <div className="relative z-10 w-full max-w-sm rounded-3xl bg-white px-6 py-8 shadow-2xl ring-1 shadow-blue-950/60 ring-white/10">
        <div className="flex items-center gap-2">
          <Image src="/icons/icon-192.png" alt="" width={32} height={32} className="rounded-lg" />
          <span className="text-[17px] font-bold">팩트알림</span>
          <span className="rounded-md bg-slate-900 px-2 py-0.5 text-[12px] font-semibold text-white">관리자</span>
        </div>
        <h1 className="mt-6 text-[24px] font-bold">관리자 로그인</h1>
        <p className="mt-1 text-[14px] text-slate-500">관리자로 등록된 아이디만 들어올 수 있어요</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <TextField
            label="아이디"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            maxLength={20}
          />
          <PasswordField
            label="비밀번호"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            maxLength={64}
          />
          {error && (
            <p role="alert" className="text-[14px] font-medium text-red-500">
              {error}
            </p>
          )}
          <div className="pt-1">
            <SubmitButton disabled={working || !username.trim() || !password}>
              {working ? "확인하는 중" : "들어가기"}
            </SubmitButton>
          </div>
        </form>

        <p className="mt-6 text-[12px] leading-relaxed break-keep text-slate-400">
          관리자로 들어가면 이 브라우저는 관리자 계정으로 로그인돼요. 관리는 컴퓨터에서 하는 걸 추천해요.
        </p>
        <Link href="/" className="mt-4 block text-center text-[13px] font-semibold text-slate-500">
          앱으로 돌아가기
        </Link>
      </div>
    </div>
  );
}

// 관리자 로그인 배경: 빛 번짐, 흐릿한 격자, 큰 글자, 위아래 안내 줄
function LoginBackdrop() {
  return (
    <>
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_#1e3a8a_0%,_transparent_60%)] opacity-70" />
      <div
        aria-hidden
        className="absolute inset-0 opacity-[0.08]"
        style={{
          backgroundImage:
            "linear-gradient(#ffffff 1px, transparent 1px), linear-gradient(90deg, #ffffff 1px, transparent 1px)",
          backgroundSize: "44px 44px",
          maskImage: "radial-gradient(ellipse at center, black 25%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse at center, black 25%, transparent 75%)",
        }}
      />
      <div aria-hidden className="absolute -top-40 -left-32 h-[30rem] w-[30rem] rounded-full bg-blue-600/35 blur-3xl" />
      <div aria-hidden className="absolute -right-28 -bottom-44 h-[32rem] w-[32rem] rounded-full bg-indigo-500/30 blur-3xl" />
      <div aria-hidden className="absolute top-1/4 right-[15%] h-60 w-60 rounded-full bg-cyan-400/15 blur-3xl" />
      <p
        aria-hidden
        className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-[18%] text-[17vw] leading-none font-black tracking-tighter whitespace-nowrap text-white/[0.035] select-none"
      >
        FACT ALARM
      </p>
      <div className="absolute top-0 right-0 left-0 flex items-center justify-between px-6 py-5 text-[12px] font-semibold tracking-wide text-slate-400">
        <span>FACT ALARM · ADMIN CONSOLE</span>
        <span className="hidden items-center gap-1.5 sm:flex">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          보안 연결
        </span>
      </div>
      <p className="absolute right-0 bottom-5 left-0 text-center text-[12px] text-slate-500">
        관리자 작업은 모두 활동 기록에 남아요
      </p>
    </>
  );
}
