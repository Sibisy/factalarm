"use client";

import { useState, type ReactNode } from "react";
import type { AdminStats } from "@/lib/admin-server";
import { CATEGORIES } from "@/lib/categories";
import { toKstDate } from "@/lib/admin-stats";
import { formatDate } from "@/lib/format";
import { getStageText, STAGES } from "@/lib/stage-labels";
import type { Navigate } from "./admin-nav";
import { adminPost, Loading, useAdminData } from "./use-admin-data";

export function Panel({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-slate-200 bg-white px-5 py-4 ${className}`}>
      {title && <h2 className="mb-3 text-[15px] font-bold">{title}</h2>}
      {children}
    </section>
  );
}

export function AdminStatsView({ onNavigate }: { onNavigate: Navigate }) {
  const { state, reload } = useAdminData<AdminStats>("/api/admin/stats");
  if (state.status !== "ready") return <Loading state={state} />;
  const { statsSince, excluded, totals, stages, categories, daily, schools, schoolNames } = state.data;

  const tiles = [
    {
      label: "등록된 소문",
      value: totals.claims,
      sub: totals.hiddenClaims ? `숨김 ${totals.hiddenClaims}` : null,
      go: () => onNavigate({ tab: "claims", filter: { label: "실제 소문 전체" } }),
    },
    {
      label: "사용자",
      value: totals.users,
      sub: "실제로 써 본 사람",
      go: () => onNavigate({ tab: "members", filter: { label: "가입한 회원" } }),
    },
    {
      label: "가입한 회원",
      value: totals.accounts,
      sub: null,
      go: () => onNavigate({ tab: "members", filter: { label: "가입한 회원" } }),
    },
    {
      label: "알림 켠 기기",
      value: totals.pushSubscriptions,
      sub: null,
      go: () => onNavigate({ tab: "members", filter: { label: "알림 켠 회원", push: true } }),
    },
    {
      label: "나도 궁금해요",
      value: totals.follows,
      sub: null,
      go: () => onNavigate({ tab: "claims", filter: { label: "궁금해요 많은 순", sort: "followers" } }),
    },
    {
      label: "새 이의 제기",
      value: totals.openDisputes,
      sub: null,
      alert: totals.openDisputes > 0,
      go: () => onNavigate({ tab: "disputes" }),
    },
  ];
  const maxDaily = Math.max(1, ...daily.map(({ count }) => count));
  const weekTotal = daily.slice(-7).reduce((sum, { count }) => sum + count, 0);

  return (
    <div className="space-y-4">
      <StatsBasis since={statsSince} excluded={excluded} onChanged={reload} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {tiles.map(({ label, value, sub, alert, go }) => (
          <button
            key={label}
            type="button"
            onClick={go}
            className={`group rounded-2xl border bg-white px-4 py-3 text-left transition hover:-translate-y-0.5 hover:shadow-md ${
              alert ? "border-red-200" : "border-slate-200 hover:border-blue-300"
            }`}
          >
            <p className="flex items-center justify-between text-[12px] font-medium text-slate-500">
              {label}
              <span aria-hidden className="text-slate-300 group-hover:text-blue-500">
                ›
              </span>
            </p>
            <p className={`mt-1 text-[26px] font-bold ${alert ? "text-red-500" : ""}`}>
              {value.toLocaleString("ko-KR")}
            </p>
            {sub && <p className="text-[12px] text-slate-500">{sub}</p>}
          </button>
        ))}
      </div>

      <Panel title={`최근 14일 등록 · 이번 주 ${weekTotal}건 (막대를 누르면 그날 소문)`}>
        <div className="flex h-36 items-end gap-1.5">
          {daily.map(({ date, count }) => (
            <button
              key={date}
              type="button"
              disabled={count === 0}
              onClick={() => onNavigate({ tab: "claims", filter: { label: `${date} 등록`, date } })}
              aria-label={`${date} ${count}건`}
              title={`${date} ${count}건`}
              className="group flex flex-1 flex-col items-center gap-1 disabled:cursor-default"
            >
              <span className="text-[11px] text-slate-500">{count || ""}</span>
              <div
                className="w-full rounded-t-md bg-blue-500 group-enabled:group-hover:bg-blue-700"
                style={{ height: `${Math.max((count / maxDaily) * 100, count ? 4 : 1)}px`, opacity: count ? 1 : 0.15 }}
              />
              <span className="text-[10px] text-slate-400">{date.slice(8)}</span>
            </button>
          ))}
        </div>
      </Panel>

      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="단계별 소문">
          <BarList
            rows={STAGES.map((stage) => ({
              label: getStageText(stage),
              count: stages[stage] ?? 0,
              go: () => onNavigate({ tab: "claims", filter: { label: `단계: ${getStageText(stage)}`, stage } }),
            }))}
          />
        </Panel>
        <Panel title="분야별 소문">
          <BarList
            rows={CATEGORIES.map(({ value, label }) => ({
              label,
              count: categories[value] ?? 0,
              go: () => onNavigate({ tab: "claims", filter: { label: `분야: ${label}`, category: value } }),
            }))}
          />
        </Panel>
        <Panel title="학교별 사용자 (상위 10)" className="md:col-span-2">
          <BarList
            rows={schools.map(([school, count]) => ({
              label: schoolNames[school] ? `${schoolNames[school]} (${school})` : school,
              count,
              go: () => onNavigate({ tab: "members", filter: { label: `학교 코드: ${school}`, school } }),
            }))}
            empty="학교 코드를 입력한 사용자가 아직 없어요."
          />
        </Panel>
      </div>
    </div>
  );
}

function BarList({
  rows,
  empty,
}: {
  rows: { label: string; count: number; go: () => void }[];
  empty?: string;
}) {
  const max = Math.max(1, ...rows.map(({ count }) => count));
  if (rows.length === 0) return <p className="text-[14px] text-slate-500">{empty}</p>;
  return (
    <ul className="space-y-1">
      {rows.map(({ label, count, go }) => (
        <li key={label}>
          <button
            type="button"
            onClick={go}
            disabled={count === 0}
            className="grid w-full grid-cols-[9rem_1fr_2.5rem] items-center gap-3 rounded-lg px-2 py-1.5 text-left text-[13px] enabled:hover:bg-slate-50 disabled:opacity-60"
          >
            <span className="truncate text-slate-700">{label}</span>
            <span className="h-2.5 rounded-full bg-slate-100">
              <span className="block h-2.5 rounded-full bg-blue-500" style={{ width: `${(count / max) * 100}%` }} />
            </span>
            <span className="text-right font-semibold">{count}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function StatsBasis({
  since,
  excluded,
  onChanged,
}: {
  since: string;
  excluded: AdminStats["excluded"];
  onChanged: () => void;
}) {
  const [date, setDate] = useState(toKstDate(since));
  const [working, setWorking] = useState(false);
  const parts = [
    excluded.testClaims ? `테스트 소문 ${excluded.testClaims}개` : null,
    excluded.beforeSince ? `기준일 전 소문 ${excluded.beforeSince}개` : null,
    excluded.adminProfiles ? `관리자 계정 ${excluded.adminProfiles}개` : null,
  ].filter(Boolean);

  async function save() {
    setWorking(true);
    await adminPost("/api/admin/settings", { statsSince: `${date}T00:00:00+09:00` });
    setWorking(false);
    onChanged();
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-blue-100 bg-blue-50 px-5 py-3 md:flex-row md:items-center md:justify-between">
      <p className="text-[13px] leading-relaxed break-keep text-blue-900">
        <b>{formatDate(since)}</b>부터 센 실제 숫자예요.
        {parts.length > 0 && <> {parts.join(", ")}는 뺐어요.</>}
      </p>
      <div className="flex shrink-0 items-center gap-2">
        <label className="sr-only" htmlFor="stats-since">
          통계 기준일
        </label>
        <input
          id="stats-since"
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
          className="h-9 rounded-lg border border-blue-200 bg-white px-2 text-[13px]"
        />
        <button
          type="button"
          onClick={save}
          disabled={working || !date || date === toKstDate(since)}
          className="h-9 rounded-lg bg-blue-600 px-3 text-[13px] font-semibold text-white disabled:opacity-40"
        >
          기준일 바꾸기
        </button>
      </div>
    </div>
  );
}
