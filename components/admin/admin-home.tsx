"use client";

import { useState } from "react";
import { AdminClaimDetailPanel } from "./admin-claim-detail";
import type { AdminAction, AdminClaim, AdminStats } from "@/lib/admin-server";
import { toKstDate } from "@/lib/admin-stats";
import { formatDate } from "@/lib/format";
import { StageBadge } from "../stage-badge";
import type { Navigate } from "./admin-nav";
import { ACTION_LABELS } from "./admin-actions";
import { Panel } from "./admin-stats";
import { useAdminData } from "./use-admin-data";

function todayLabel(): string {
  return new Date().toLocaleDateString("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "long",
    day: "numeric",
    weekday: "long",
  });
}

function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl bg-slate-200/70 ${className}`} />;
}

// 관리자 홈: 지금 처리할 일, 바로가기, 최근 소문, 최근 활동
export function AdminHome({ username, onNavigate }: { username: string | null; onNavigate: Navigate }) {
  const stats = useAdminData<AdminStats>("/api/admin/stats").state;
  const claims = useAdminData<AdminClaim[]>("/api/admin/claims?q=").state;
  const actions = useAdminData<AdminAction[]>("/api/admin/actions").state;
  const settings = useAdminData<{ notice: string }>("/api/admin/settings").state;
  const [openId, setOpenId] = useState<string | null>(null);

  const today = toKstDate(new Date());
  const todayClaims = claims.status === "ready" ? claims.data.filter((c) => !c.is_test && toKstDate(c.created_at) === today).length : null;
  const hiddenClaims = claims.status === "ready" ? claims.data.filter((c) => c.hidden).length : null;
  const openDisputes = stats.status === "ready" ? stats.data.totals.openDisputes : null;
  const notice = settings.status === "ready" ? settings.data.notice : null;

  const todos = [
    {
      label: "새 이의 제기",
      value: openDisputes,
      hint: openDisputes ? "학생들이 판단을 다시 봐 달라고 했어요" : "처리할 게 없어요",
      tone: openDisputes ? "red" : "plain",
      go: () => onNavigate({ tab: "disputes" }),
    },
    {
      label: "오늘 등록된 소문",
      value: todayClaims,
      hint: "테스트 소문은 빼고 셌어요",
      tone: "blue",
      go: () => onNavigate({ tab: "claims", filter: { label: `${today} 등록`, date: today } }),
    },
    {
      label: "숨긴 소문",
      value: hiddenClaims,
      hint: "다른 학생에게 안 보이는 소문",
      tone: "plain",
      go: () => onNavigate({ tab: "claims", filter: { label: "숨긴 소문", hidden: true } }),
    },
    {
      label: "홈 공지",
      value: notice === null ? null : notice ? "게시 중" : "없음",
      hint: notice ? notice : "홈 화면에 띄울 공지를 쓸 수 있어요",
      tone: notice ? "blue" : "plain",
      go: () => onNavigate({ tab: "notice" }),
    },
  ] as const;

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-3xl bg-slate-950 px-6 py-6 text-white">
        <div aria-hidden className="absolute -top-20 -right-10 h-56 w-56 rounded-full bg-blue-600/40 blur-3xl" />
        <div aria-hidden className="absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-indigo-500/30 blur-3xl" />
        <div className="relative">
          <p className="text-[13px] font-semibold text-blue-300">{todayLabel()}</p>
          <h1 className="mt-1 text-[26px] font-bold">{username ?? "관리자"}님, 안녕하세요</h1>
          <p className="mt-1 text-[14px] text-slate-300">
            {openDisputes ? `처리할 이의 제기가 ${openDisputes}건 있어요.` : "지금 급하게 처리할 일은 없어요."}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <QuickButton onClick={() => onNavigate({ tab: "notice" })}>공지 쓰기</QuickButton>
            <QuickButton onClick={() => onNavigate({ tab: "stats" })}>통계 보기</QuickButton>
            <a
              href="/api/admin/export"
              download
              className="rounded-lg bg-white/10 px-3.5 py-2 text-[13px] font-semibold hover:bg-white/20"
            >
              CSV 내려받기
            </a>
            <a
              href="/app"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg bg-white/10 px-3.5 py-2 text-[13px] font-semibold hover:bg-white/20"
            >
              앱 새 창으로 보기
            </a>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {todos.map(({ label, value, hint, tone, go }) => (
          <button
            key={label}
            type="button"
            onClick={go}
            className={`group rounded-2xl border bg-white px-4 py-4 text-left transition hover:-translate-y-0.5 hover:shadow-md ${
              tone === "red" ? "border-red-200" : "border-slate-200 hover:border-blue-300"
            }`}
          >
            <p className="flex items-center justify-between text-[12px] font-semibold text-slate-500">
              {label}
              <span aria-hidden className="text-slate-300 group-hover:text-blue-500">
                ›
              </span>
            </p>
            {value === null ? (
              <Skeleton className="mt-2 h-8 w-16" />
            ) : (
              <p
                className={`mt-1 text-[26px] font-bold ${
                  tone === "red" ? "text-red-500" : tone === "blue" ? "text-blue-600" : "text-slate-900"
                }`}
              >
                {value}
              </p>
            )}
            <p className="mt-1 line-clamp-1 text-[12px] text-slate-500">{hint}</p>
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="최근 등록된 소문">
          {claims.status !== "ready" ? (
            <div className="space-y-2">
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
            </div>
          ) : claims.data.length === 0 ? (
            <p className="text-[14px] text-slate-500">아직 등록된 소문이 없어요.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {claims.data.slice(0, 5).map((claim) => (
                <li key={claim.id} className="flex items-center gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <button type="button" onClick={() => setOpenId(claim.id)} className="block w-full truncate text-left text-[14px] font-semibold hover:underline">
                      {claim.text}
                    </button>
                    <p className="text-[12px] text-slate-500">
                      {formatDate(claim.created_at)}
                      {claim.is_test && " · 테스트"}
                      {claim.hidden && " · 숨김"}
                    </p>
                  </div>
                  <StageBadge stage={claim.stage} />
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            onClick={() => onNavigate({ tab: "claims" })}
            className="mt-3 text-[13px] font-semibold text-blue-600 hover:underline"
          >
            소문 관리로 가기 ›
          </button>
        </Panel>

        <Panel title="최근 관리자 활동">
          {actions.status !== "ready" ? (
            <div className="space-y-2">
              <Skeleton className="h-8" />
              <Skeleton className="h-8" />
              <Skeleton className="h-8" />
            </div>
          ) : actions.data.length === 0 ? (
            <p className="text-[14px] text-slate-500">아직 기록이 없어요.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {actions.data.slice(0, 6).map((action) => (
                <li key={action.id} className="flex items-center justify-between gap-3 py-2.5 text-[13px]">
                  <span>
                    <span className="font-semibold">{action.adminName ?? "관리자"}</span>
                    <span className="text-slate-500"> · {ACTION_LABELS[action.action] ?? action.action}</span>
                  </span>
                  <span className="shrink-0 text-[12px] text-slate-400">
                    {new Date(action.created_at).toLocaleString("ko-KR", {
                      timeZone: "Asia/Seoul",
                      month: "numeric",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            onClick={() => onNavigate({ tab: "actions" })}
            className="mt-3 text-[13px] font-semibold text-blue-600 hover:underline"
          >
            활동 기록 전체 보기 ›
          </button>
        </Panel>
      </div>
      {openId && <AdminClaimDetailPanel claimId={openId} onClose={() => setOpenId(null)} />}
    </div>
  );
}

function QuickButton({ onClick, children }: { onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-lg bg-blue-600 px-3.5 py-2 text-[13px] font-semibold hover:bg-blue-500"
    >
      {children}
    </button>
  );
}
