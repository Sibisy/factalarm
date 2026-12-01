"use client";

import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { toCredentialEmail } from "@/lib/account-rules";
import { clearProfileCache } from "@/lib/auth";
import { createClient } from "@/lib/supabase/client";
import { PasswordField, SubmitButton, TextField } from "../account-fields";
import { AdminClaims } from "./admin-claims";
import { AdminDisputes } from "./admin-disputes";
import { AdminMembers } from "./admin-members";
import { AdminStatsView } from "./admin-stats";

const TABS = [
  { key: "stats", label: "통계" },
  { key: "disputes", label: "이의 제기" },
  { key: "claims", label: "소문" },
  { key: "members", label: "회원" },
] as const;

type Tab = (typeof TABS)[number]["key"];
type Me = { admin: boolean; username: string | null };

async function fetchMe(): Promise<Me> {
  const response = await fetch("/api/admin/me", { cache: "no-store" });
  return z.object({ admin: z.boolean(), username: z.string().nullable() }).parse(await response.json());
}

export function AdminApp() {
  const [me, setMe] = useState<Me | null>(null);
  const [tab, setTab] = useState<Tab>("stats");

  useEffect(() => {
    fetchMe()
      .then(setMe)
      .catch(() => setMe({ admin: false, username: null }));
  }, []);

  async function handleLogout() {
    await createClient().auth.signOut();
    clearProfileCache();
    setMe({ admin: false, username: null });
  }

  if (!me) return null;
  if (!me.admin) return <AdminLogin onLoggedIn={setMe} />;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[13px] text-slate-500">관리자</p>
          <h1 className="text-2xl font-bold">{me.username ?? "관리자"}</h1>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="h-10 rounded-xl bg-slate-100 px-4 text-[14px] font-semibold text-slate-700"
        >
          로그아웃
        </button>
      </div>

      <nav className="flex gap-1 rounded-xl bg-slate-100 p-1" aria-label="관리자 메뉴">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            aria-pressed={tab === key}
            onClick={() => setTab(key)}
            className={`h-10 flex-1 rounded-lg text-[14px] font-semibold ${
              tab === key ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === "stats" && <AdminStatsView />}
      {tab === "disputes" && <AdminDisputes />}
      {tab === "claims" && <AdminClaims />}
      {tab === "members" && <AdminMembers />}
    </div>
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
    <div className="pt-4">
      <p className="text-[14px] font-semibold text-blue-600">팩트알림 관리자</p>
      <h1 className="mt-1 text-[26px] leading-snug font-bold">관리자 로그인</h1>
      <p className="mt-2 text-[15px] text-slate-500">관리자로 등록된 아이디만 들어올 수 있어요</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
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
        <div className="pt-2">
          <SubmitButton disabled={working || !username.trim() || !password}>
            {working ? "확인하는 중" : "들어가기"}
          </SubmitButton>
        </div>
      </form>

      <p className="mt-10 rounded-xl bg-slate-100 px-4 py-3 text-[13px] leading-relaxed break-keep text-slate-600">
        관리자로 들어가면 이 브라우저에서 쓰던 학생 기록과는 따로 돼요. 관리는 컴퓨터에서 하는 걸 추천해요.
      </p>
    </div>
  );
}
