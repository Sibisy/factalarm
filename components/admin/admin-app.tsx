"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { toCredentialEmail } from "@/lib/account-rules";
import { refreshHeaderLabel } from "@/lib/account-store";
import { clearProfileCache } from "@/lib/auth";
import { createClient } from "@/lib/supabase/client";
import { PasswordField, SubmitButton, TextField } from "../account-fields";
import { AdminActions } from "./admin-actions";
import { AdminClaims } from "./admin-claims";
import { AdminControls } from "./admin-controls";
import { AdminDisputes } from "./admin-disputes";
import { AdminHome } from "./admin-home";
import { AdminTitles } from "./admin-titles";
import { hasRole, type AdminRole } from "@/lib/admin-roles";
import { LockedPanel, LockIcon } from "./admin-lock";
import { AdminMembers } from "./admin-members";
import type { ClaimFilter, MemberFilter, NavTarget } from "./admin-nav";
import { AdminNotice } from "./admin-notice";
import { AdminSchools } from "./admin-schools";
import { AdminStatsView } from "./admin-stats";
import { clearAdminCache } from "./use-admin-data";

const GROUPS = ["개요", "운영", "사람·기록"] as const;

const TABS = [
  { key: "home", group: "개요", label: "관리자 홈", description: "" },
  { key: "stats", group: "개요", label: "통계", description: "앱이 얼마나 쓰이고 있는지 봐요. 숫자나 줄을 누르면 해당 목록으로 가요." },
  { key: "disputes", group: "운영", label: "이의 제기", description: "학생들이 이 판단이 이상해요를 누른 내용이에요." },
  { key: "claims", group: "운영", label: "소문 관리", description: "부적절한 소문을 숨기거나, 테스트로 표시하거나, 지금 바로 다시 검색해요." },
  { key: "schools", group: "운영", label: "학교 관리", description: "학생들이 만든 학교 목록이에요. 이름을 고치거나, 테스트로 표시하거나, 숨기거나 지워요." },
  { key: "controls", group: "운영", label: "통제", description: "긴급 스위치로 기능을 잠깐 멈추고, 하루 제한과 시연 패널을 정하고, 차단한 사용자를 관리해요. 바꾸기는 최고 관리자만 해요." },
  { key: "notice", group: "운영", label: "공지", description: "홈 화면 맨 위에 보여줄 공지를 쓰고 내려요." },
  { key: "members", group: "사람·기록", label: "회원", description: "가입한 회원 명단이에요. 아이디·닉네임·학교 코드만 보관해요." },
  { key: "titles", group: "사람·기록", label: "칭호 관리", description: "칭호를 고르면 사람들이, 사람을 고르면 칭호가 나와요. 골라서 주거나 빼앗아요. 초기화하면 조건을 채울 때 다시 받아요. 최고 관리자만 쓸 수 있어요." },
  { key: "actions", group: "사람·기록", label: "활동 기록", description: "관리자가 무엇을 했는지 모두 남겨요. 화면에서는 지울 수 없어요." },
] as const;

type Tab = (typeof TABS)[number]["key"];

// 단계가 모자라면 자물쇠를 보여주는 메뉴 (권한 표: docs/TITLES.md)
const TAB_MIN: Partial<Record<Tab, AdminRole>> = { notice: "general", titles: "super" };
type Me = { admin: boolean; username: string | null; role?: "super" | "general" | "sub" | null };

async function fetchMe(): Promise<Me> {
  const response = await fetch("/api/admin/me", { cache: "no-store" });
  return z
    .object({ admin: z.boolean(), username: z.string().nullable(), role: z.enum(["super", "general", "sub"]).nullable().optional() })
    .parse(await response.json());
}

async function fetchOpenDisputes(): Promise<number> {
  const response = await fetch("/api/admin/stats", { cache: "no-store" });
  if (!response.ok) return 0;
  const parsed = z.object({ totals: z.object({ openDisputes: z.number() }) }).safeParse(await response.json());
  return parsed.success ? parsed.data.totals.openDisputes : 0;
}

export function AdminApp() {
  const [me, setMe] = useState<Me | null>(null);
  const [tab, setTab] = useState<Tab>("home");
  const [refreshKey, setRefreshKey] = useState(0);
  const [updatedAt, setUpdatedAt] = useState(() => new Date());
  const [openDisputes, setOpenDisputes] = useState(0);
  const [claimFilter, setClaimFilter] = useState<ClaimFilter | undefined>(undefined);
  const [memberFilter, setMemberFilter] = useState<MemberFilter | undefined>(undefined);

  // 메뉴를 직접 누르면 걸러보기 없이, 대시보드에서 누르면 걸러서 연다.
  function openTab(next: Tab) {
    setClaimFilter(undefined);
    setMemberFilter(undefined);
    setTab(next);
    setUpdatedAt(new Date());
  }

  function navigate(target: NavTarget) {
    setClaimFilter(target.tab === "claims" ? target.filter : undefined);
    setMemberFilter(target.tab === "members" ? target.filter : undefined);
    setTab(target.tab);
    setUpdatedAt(new Date());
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
    clearAdminCache();
    refreshHeaderLabel();
    setMe({ admin: false, username: null });
  }

  if (!me) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-950 text-[14px] text-slate-400">
        <span className="mr-2 h-2 w-2 animate-pulse rounded-full bg-blue-400" />
        관리자 확인 중
      </div>
    );
  }
  if (!me.admin) return <AdminLogin onLoggedIn={setMe} />;

  const current = TABS.find(({ key }) => key === tab) ?? TABS[0];
  const role = me.role ?? null;
  const isLocked = (key: Tab) => {
    const min = TAB_MIN[key];
    return !!min && !hasRole(role, min);
  };
  const lockedMin = isLocked(tab) ? TAB_MIN[tab] : undefined;
  const goHome = () => openTab("home");
  const refresh = () => {
    setRefreshKey((value) => value + 1);
    setUpdatedAt(new Date());
  };

  return (
    <div className="flex min-h-dvh">
      {/* 컴퓨터: 왼쪽 어두운 메뉴 */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col bg-slate-950 text-slate-300 md:flex">
        <button type="button" onClick={goHome} className="flex items-center gap-2.5 px-5 pt-5 pb-6 text-left">
          <Image src="/icons/icon-192.png" alt="" width={30} height={30} className="rounded-lg" />
          <span>
            <span className="block text-[16px] leading-tight font-bold text-white">팩트알림</span>
            <span className="block text-[11px] font-semibold tracking-wider text-blue-300">ADMIN CONSOLE</span>
          </span>
        </button>
        <nav className="flex-1 space-y-5 overflow-y-auto px-3" aria-label="관리자 메뉴">
          {GROUPS.map((group) => (
            <div key={group}>
              <p className="px-3 pb-1.5 text-[11px] font-semibold tracking-wider text-slate-500">{group}</p>
              <div className="space-y-0.5">
                {TABS.filter((item) => item.group === group).map(({ key, label }) => (
                  <NavItem
                    key={key}
                    active={tab === key}
                    onClick={() => openTab(key)}
                    badge={key === "disputes" ? openDisputes : 0}
                    locked={isLocked(key)}
                  >
                    {label}
                  </NavItem>
                ))}
              </div>
            </div>
          ))}
        </nav>
        <div className="border-t border-white/10 p-3">
          <div className="flex items-center gap-2.5 rounded-xl bg-white/5 px-3 py-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-[13px] font-bold text-white">
              {(me.username ?? "관").slice(0, 1).toUpperCase()}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-semibold text-white">{me.username}</span>
              <span className="block text-[11px] text-emerald-300">최고 관리자</span>
            </span>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            <a
              href="/app"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg bg-white/5 py-2 text-center text-[12px] font-semibold text-slate-300 hover:bg-white/10"
            >
              앱에서 보기 ↗
            </a>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg bg-white/5 py-2 text-[12px] font-semibold text-slate-300 hover:bg-white/10"
            >
              로그아웃
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* 폰: 위쪽 어두운 바와 가로 메뉴 */}
        <header className="sticky top-0 z-30 bg-slate-950 text-white md:hidden">
          <div className="flex h-14 items-center justify-between px-4">
            <button type="button" onClick={goHome} className="flex items-center gap-2">
              <Image src="/icons/icon-192.png" alt="" width={26} height={26} className="rounded-lg" />
              <span className="text-[16px] font-bold">팩트알림</span>
              <span className="rounded bg-white/15 px-1.5 py-0.5 text-[11px] font-semibold">ADMIN</span>
            </button>
            <button type="button" onClick={handleLogout} className="rounded-lg bg-white/10 px-3 py-1.5 text-[13px] font-semibold">
              로그아웃
            </button>
          </div>
          <nav className="flex gap-1 overflow-x-auto px-3 pb-2" aria-label="관리자 메뉴">
            {TABS.map(({ key, label }) => (
              <NavItem
                key={key}
                active={tab === key}
                onClick={() => openTab(key)}
                badge={key === "disputes" ? openDisputes : 0}
                locked={isLocked(key)}
                compact
              >
                {label}
              </NavItem>
            ))}
          </nav>
        </header>

        {/* 위쪽 상태 줄: 경로, 마지막 갱신, 새로고침 */}
        <div className="sticky top-0 z-20 hidden h-14 items-center justify-between border-b border-slate-200 bg-white/90 px-8 backdrop-blur md:flex">
          <p className="text-[13px] text-slate-500">
            <button type="button" onClick={goHome} className="hover:text-slate-900">
              관리자
            </button>
            <span className="mx-2 text-slate-300">/</span>
            <span className="font-semibold text-slate-900">{current.label}</span>
          </p>
          <div className="flex items-center gap-3 text-[12px] text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              정상 운영 중
            </span>
            <span>마지막 갱신 {formatClock(updatedAt)}</span>
            <button
              type="button"
              onClick={refresh}
              className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50"
            >
              새로고침
            </button>
          </div>
        </div>

        <main className="min-w-0 flex-1 bg-slate-50 px-4 py-6 md:px-8">
          <div className="mx-auto max-w-6xl" key={`${tab}-${refreshKey}`}>
            {tab !== "home" && (
              <>
                <h1 className="text-[24px] font-bold">{current.label}</h1>
                <p className="mt-1 mb-6 text-[14px] text-slate-500">{current.description}</p>
              </>
            )}
            {lockedMin && <LockedPanel min={lockedMin} />}
            {tab === "home" && <AdminHome username={me.username} onNavigate={navigate} />}
            {tab === "stats" && <AdminStatsView onNavigate={navigate} />}
            {tab === "disputes" && <AdminDisputes canModerate={hasRole(role, "general")} />}
            {tab === "claims" && (
              <AdminClaims
                key={claimFilter?.label ?? "all"}
                canModerate={hasRole(role, "general")}
                filter={claimFilter}
                onClearFilter={() => setClaimFilter(undefined)}
              />
            )}
            {tab === "members" && (
              <AdminMembers isSuper={role === "super"} canModerate={hasRole(role, "general")} filter={memberFilter} onClearFilter={() => setMemberFilter(undefined)} />
            )}
            {tab === "schools" && <AdminSchools canModerate={hasRole(role, "general")} canDelete={role === "super"} />}
            {tab === "controls" && <AdminControls isSuper={role === "super"} canModerate={hasRole(role, "general")} />}
            {tab === "notice" && !lockedMin && <AdminNotice />}
            {tab === "actions" && <AdminActions />}
            {tab === "titles" && !lockedMin && <AdminTitles isSuper={role === "super"} />}
          </div>
        </main>
      </div>
    </div>
  );
}

function formatClock(date: Date): string {
  return date.toLocaleTimeString("ko-KR", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit" });
}

function NavItem({
  active,
  onClick,
  badge,
  compact,
  locked,
  children,
}: {
  active: boolean;
  onClick: () => void;
  badge: number;
  compact?: boolean;
  locked?: boolean;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-current={active ? "page" : undefined}
      onClick={onClick}
      className={`flex shrink-0 items-center justify-between gap-2 rounded-lg px-3 text-[14px] font-semibold ${
        compact ? "h-9" : "h-10 w-full"
      } ${active ? "bg-blue-600 text-white" : "text-slate-300 hover:bg-white/10 hover:text-white"}`}
    >
      <span className="flex items-center gap-1.5">
        {children}
        {locked && (
          <span className={active ? "text-white/70" : "text-slate-500"}>
            <LockIcon />
          </span>
        )}
      </span>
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
    refreshHeaderLabel();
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
        <Link href="/app" className="mt-4 block text-center text-[13px] font-semibold text-slate-500">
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
