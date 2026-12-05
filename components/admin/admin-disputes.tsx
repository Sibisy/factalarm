"use client";

import { AdminClaimDetailPanel } from "./admin-claim-detail";
import { useState } from "react";
import type { AdminDispute } from "@/lib/admin-server";
import { formatDate } from "@/lib/format";
import { getStageText } from "@/lib/stage-labels";
import { BlockButton } from "./block-button";
import { adminPost, Loading, useAdminData } from "./use-admin-data";

const STATUS = {
  open: { label: "새로 들어옴", color: "bg-red-50 text-red-700" },
  reviewed: { label: "확인함", color: "bg-amber-50 text-amber-700" },
  accepted: { label: "받아들임", color: "bg-emerald-50 text-emerald-700" },
  closed: { label: "처리 끝", color: "bg-slate-100 text-slate-500" },
} as const;

const FILTERS = [
  { key: "open", label: "새로 들어옴" },
  { key: "all", label: "전체" },
] as const;

// canModerate: 보낸 사람 차단은 일반 관리자 이상
export function AdminDisputes({ canModerate }: { canModerate: boolean }) {
  const { state, reload } = useAdminData<AdminDispute[]>("/api/admin/disputes");
  const [filter, setFilter] = useState<"open" | "all">("open");
  const [working, setWorking] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  if (state.status !== "ready") return <Loading state={state} />;
  const disputes = state.data.filter((dispute) => filter === "all" || dispute.status !== "closed");

  async function update(id: string, status: AdminDispute["status"]) {
    setWorking(id);
    await adminPost(`/api/admin/disputes/${id}`, { status });
    setWorking(null);
    reload();
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        {FILTERS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`rounded-lg px-3 py-1.5 text-[13px] font-semibold ${
              filter === key ? "bg-slate-900 text-white" : "border border-slate-200 bg-white text-slate-600"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {disputes.length === 0 && (
        <p className="rounded-xl bg-white px-4 py-3 text-[14px] text-slate-600">처리할 이의 제기가 없어요.</p>
      )}

      {message && (
        <p role="status" className="rounded-xl bg-blue-50 px-4 py-2 text-[13px] text-blue-800">
          {message}
        </p>
      )}

      <ul className="grid gap-3 lg:grid-cols-2">
        {disputes.map((dispute) => (
          <li key={dispute.id} className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
            <div className="flex items-center justify-between gap-2">
              <span className={`rounded-md px-2 py-0.5 text-[12px] font-semibold ${STATUS[dispute.status].color}`}>
                {STATUS[dispute.status].label}
              </span>
              <span className="text-[12px] text-slate-400">{formatDate(dispute.created_at)}</span>
            </div>
            <button type="button" onClick={() => setOpenId(dispute.claim.id)} className="mt-2 block text-left text-[15px] font-semibold hover:underline">
              {dispute.claim.text}
            </button>
            <p className="text-[12px] text-slate-500">지금 단계 · {getStageText(dispute.claim.stage)}</p>
            <p className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-[14px] break-keep whitespace-pre-wrap text-slate-700">
              {dispute.reason}
            </p>
            {dispute.evidence_url && (
              <a
                href={dispute.evidence_url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="mt-2 block truncate text-[13px] font-semibold text-blue-600"
              >
                근거 링크 · {dispute.evidence_url}
              </a>
            )}
            <div className="mt-3 flex gap-2">
              {dispute.status !== "accepted" && (
                <button
                  type="button"
                  disabled={working === dispute.id}
                  onClick={() => update(dispute.id, "accepted")}
                  className="h-9 flex-1 rounded-lg bg-emerald-50 text-[13px] font-semibold text-emerald-700 disabled:opacity-50"
                >
                  받아들임
                </button>
              )}
              {dispute.status !== "reviewed" && (
                <button
                  type="button"
                  disabled={working === dispute.id}
                  onClick={() => update(dispute.id, "reviewed")}
                  className="h-9 flex-1 rounded-lg bg-slate-100 text-[13px] font-semibold text-slate-700 disabled:opacity-50"
                >
                  확인함
                </button>
              )}
              {dispute.status !== "closed" ? (
                <button
                  type="button"
                  disabled={working === dispute.id}
                  onClick={() => update(dispute.id, "closed")}
                  className="h-9 flex-1 rounded-lg bg-blue-600 text-[13px] font-semibold text-white disabled:opacity-50"
                >
                  처리 끝
                </button>
              ) : (
                <button
                  type="button"
                  disabled={working === dispute.id}
                  onClick={() => update(dispute.id, "open")}
                  className="h-9 flex-1 rounded-lg bg-slate-100 text-[13px] font-semibold text-slate-700 disabled:opacity-50"
                >
                  다시 열기
                </button>
              )}
            </div>
            <div className="mt-2 flex justify-end">
              <BlockButton
                target={{ disputeId: dispute.id }}
                label="보낸 사람 차단"
                canModerate={canModerate}
                onDone={(text) => {
                  setMessage(text);
                  reload();
                }}
              />
            </div>
          </li>
        ))}
      </ul>
      {openId && <AdminClaimDetailPanel claimId={openId} onClose={() => setOpenId(null)} />}
    </div>
  );
}
