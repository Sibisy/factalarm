"use client";

import type { AdminStats } from "@/lib/admin-server";
import { CATEGORIES } from "@/lib/categories";
import { getStageText, STAGES } from "@/lib/stage-labels";
import { Loading, useAdminData } from "./use-admin-data";

export function AdminStatsView() {
  const { state } = useAdminData<AdminStats>("/api/admin/stats");
  if (state.status !== "ready") return <Loading state={state} />;
  const { totals, stages, categories, daily, schools } = state.data;

  const tiles = [
    { label: "등록된 소문", value: totals.claims, sub: totals.hiddenClaims ? `숨김 ${totals.hiddenClaims}` : null },
    { label: "사용자(기기 포함)", value: totals.profiles, sub: null },
    { label: "가입한 회원", value: totals.accounts, sub: null },
    { label: "알림 켠 기기", value: totals.pushSubscriptions, sub: null },
    { label: "나도 궁금해요", value: totals.follows, sub: null },
    { label: "처리 안 된 이의 제기", value: totals.openDisputes, sub: null },
  ];
  const maxDaily = Math.max(1, ...daily.map(({ count }) => count));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-2">
        {tiles.map(({ label, value, sub }) => (
          <div key={label} className="rounded-2xl bg-slate-100 px-4 py-3">
            <p className="text-[13px] text-slate-500">{label}</p>
            <p className="mt-1 text-[24px] font-bold">
              {value.toLocaleString("ko-KR")}
              {sub && <span className="ml-1.5 text-[13px] font-medium text-slate-500">{sub}</span>}
            </p>
          </div>
        ))}
      </div>

      <section>
        <h2 className="text-[17px] font-bold">최근 14일 등록</h2>
        <div className="mt-3 flex h-28 items-end gap-1" role="img" aria-label="날짜별 등록 수">
          {daily.map(({ date, count }) => (
            <div key={date} className="flex flex-1 flex-col items-center gap-1">
              <span className="text-[10px] text-slate-500">{count || ""}</span>
              <div className="w-full rounded-t bg-blue-500" style={{ height: `${(count / maxDaily) * 80}px` }} />
            </div>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-[11px] text-slate-400">
          <span>{daily[0]?.date.slice(5)}</span>
          <span>{daily.at(-1)?.date.slice(5)}</span>
        </div>
      </section>

      <BarList
        title="단계별 소문 수"
        rows={STAGES.map((stage) => [getStageText(stage), stages[stage] ?? 0])}
      />
      <BarList
        title="분야별 소문 수"
        rows={CATEGORIES.map(({ value, label }) => [label, categories[value] ?? 0])}
      />
      <BarList title="학교별 사용자 (상위 10)" rows={schools} empty="학교 코드를 입력한 사용자가 아직 없어요." />
    </div>
  );
}

function BarList({ title, rows, empty }: { title: string; rows: [string, number][]; empty?: string }) {
  const max = Math.max(1, ...rows.map(([, count]) => count));
  return (
    <section>
      <h2 className="text-[17px] font-bold">{title}</h2>
      {rows.length === 0 ? (
        <p className="mt-2 text-[14px] text-slate-500">{empty}</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {rows.map(([label, count]) => (
            <li key={label} className="grid grid-cols-[8.5rem_1fr_2.5rem] items-center gap-2 text-[13px]">
              <span className="truncate text-slate-700">{label}</span>
              <div className="h-2.5 rounded-full bg-slate-100">
                <div className="h-2.5 rounded-full bg-blue-500" style={{ width: `${(count / max) * 100}%` }} />
              </div>
              <span className="text-right font-semibold">{count}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
