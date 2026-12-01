"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import type { AdminClaim } from "@/lib/admin-server";
import { CATEGORIES } from "@/lib/categories";
import { formatDate } from "@/lib/format";
import { StageBadge } from "../stage-badge";
import { adminPost, Loading, useAdminData } from "./use-admin-data";

const CATEGORY_LABELS: Record<string, string> = Object.fromEntries(
  CATEGORIES.map(({ value, label }) => [value, label]),
);

export function AdminClaims() {
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const { state, reload } = useAdminData<AdminClaim[]>(`/api/admin/claims?q=${encodeURIComponent(search)}`);
  const [working, setWorking] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  function handleSearch(event: FormEvent) {
    event.preventDefault();
    setSearch(input.trim());
  }

  async function run(id: string, action: () => Promise<boolean>, done: string) {
    setWorking(id);
    setMessage(null);
    const ok = await action().catch(() => false);
    setMessage(ok ? done : "안 됐어요. 조금 있다가 다시 해 주세요.");
    setWorking(null);
    reload();
  }

  return (
    <div className="space-y-3">
      <form onSubmit={handleSearch} className="flex gap-2">
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="소문 내용으로 찾기"
          maxLength={50}
          className="h-11 min-w-0 flex-1 rounded-xl bg-slate-100 px-4 text-[15px] outline-none focus:bg-white focus:ring-2 focus:ring-blue-500"
        />
        <button type="submit" className="h-11 rounded-xl bg-slate-800 px-4 text-[14px] font-semibold text-white">
          찾기
        </button>
      </form>
      {message && <p className="text-[13px] text-slate-600">{message}</p>}

      {state.status !== "ready" ? (
        <Loading state={state} />
      ) : state.data.length === 0 ? (
        <p className="rounded-xl bg-slate-100 px-4 py-3 text-[14px] text-slate-600">찾은 소문이 없어요.</p>
      ) : (
        <ul className="space-y-3">
          {state.data.map((claim) => (
            <li
              key={claim.id}
              className={`rounded-2xl border px-4 py-4 ${claim.hidden ? "border-slate-200 bg-slate-50" : "border-slate-200"}`}
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <StageBadge stage={claim.stage} />
                {claim.hidden && (
                  <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[12px] font-semibold text-white">숨김</span>
                )}
              </div>
              <Link href={`/claims/${claim.id}`} className="mt-2 block text-[15px] leading-snug font-semibold">
                {claim.text}
              </Link>
              <p className="mt-1 text-[12px] text-slate-500">
                {CATEGORY_LABELS[claim.category] ?? claim.category} · {formatDate(claim.created_at)} · 궁금해요{" "}
                {claim.followers} · 이의 {claim.disputes}
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  disabled={working === claim.id}
                  onClick={() =>
                    run(
                      claim.id,
                      () => adminPost(`/api/admin/claims/${claim.id}`, { hidden: !claim.hidden }),
                      claim.hidden ? "다시 보이게 했어요." : "숨겼어요. 등록한 학생과 팔로우한 학생에게만 보여요.",
                    )
                  }
                  className="h-9 flex-1 rounded-lg bg-slate-100 text-[13px] font-semibold text-slate-700 disabled:opacity-50"
                >
                  {claim.hidden ? "다시 보이기" : "숨기기"}
                </button>
                <button
                  type="button"
                  disabled={working === claim.id}
                  onClick={() =>
                    run(claim.id, () => adminPost(`/api/admin/claims/${claim.id}/recheck`), "다시 검색했어요.")
                  }
                  className="h-9 flex-1 rounded-lg bg-slate-100 text-[13px] font-semibold text-slate-700 disabled:opacity-50"
                >
                  {working === claim.id ? "처리 중" : "지금 다시 검색"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
