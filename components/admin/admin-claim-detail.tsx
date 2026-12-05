"use client";

import { useEffect, type ReactNode } from "react";
import type { AdminClaimDetail } from "@/lib/admin-server";
import { CATEGORIES } from "@/lib/categories";
import { formatDate } from "@/lib/format";
import { toPlainText } from "@/lib/plain-text";
import { classifyEvidence } from "@/lib/stage";
import { CorrectionCard } from "../correction-card";
import { StageBadge } from "../stage-badge";
import { Loading, useAdminData } from "./use-admin-data";

const CATEGORY_LABELS: Record<string, string> = Object.fromEntries(
  CATEGORIES.map(({ value, label }) => [value, label]),
);

const RELATION = {
  refutes: { label: "반박", color: "bg-red-100 text-red-800" },
  supports: { label: "지지", color: "bg-blue-100 text-blue-800" },
  pending: { label: "판단 보류", color: "bg-slate-200 text-slate-800" },
  ignored: { label: "관련 없음", color: "bg-slate-100 text-slate-500" },
} as const;

const DISPUTE_STATUS = {
  open: "새로 들어옴",
  reviewed: "보는 중",
  accepted: "받아들임",
  closed: "닫음",
} as const;

// 관리자 화면 안에서 소문 하나를 자세히 본다. 앱으로 넘어가지 않고, 필요하면 "앱에서 보기"로 새 창을 연다.
// actions: 소문 관리 메뉴처럼 그 자리에서 바로 숨기기 등을 할 수 있게 넘겨주는 버튼들
export function AdminClaimDetailPanel({
  claimId,
  onClose,
  actions,
}: {
  claimId: string;
  onClose: () => void;
  actions?: ReactNode;
}) {
  const { state } = useAdminData<AdminClaimDetail>(`/api/admin/claims/${claimId}`);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // 뒤 화면이 같이 스크롤되지 않게
  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="소문 자세히 보기"
        onClick={(event) => event.stopPropagation()}
        className="flex h-full w-full flex-col bg-slate-50 shadow-2xl md:max-w-xl"
      >
        <div className="flex shrink-0 items-center gap-2 border-b border-slate-200 bg-white px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[20px] text-slate-500 hover:bg-slate-100"
          >
            ✕
          </button>
          <h2 className="flex-1 text-[16px] font-bold">소문 자세히 보기</h2>
          <a
            href={`/app/claims/${claimId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg bg-slate-900 px-3 py-2 text-[13px] font-semibold text-white hover:bg-slate-800"
          >
            앱에서 보기 ↗
          </a>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {state.status !== "ready" ? <Loading state={state} /> : <Body detail={state.data} actions={actions} />}
        </div>
      </div>
    </div>
  );
}

function Body({ detail, actions }: { detail: AdminClaimDetail; actions?: ReactNode }) {
  const { claim, articles, timeline, followers, disputes } = detail;
  const cardUrl = `/api/admin/claims/${claim.id}/card?v=${encodeURIComponent(claim.last_checked_at ?? claim.stage)}`;
  const shown = articles
    .map((item) => ({
      ...item,
      evidence: classifyEvidence({
        relation: item.relation,
        confidence: item.confidence,
        domain: item.article.domain,
        title: item.article.title,
        isOfficialStatement: false,
        sourceTier: "PRESS",
      }),
    }))
    .sort((a, b) => (b.article.published_at ?? "").localeCompare(a.article.published_at ?? ""));

  return (
    <>
      <section className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <StageBadge stage={claim.stage} />
          {claim.hidden && (
            <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[12px] font-semibold text-white">숨김</span>
          )}
          {claim.is_test && (
            <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[12px] font-semibold text-amber-800">테스트</span>
          )}
        </div>
        <p className="mt-2 text-[17px] leading-snug font-bold break-keep">{claim.text}</p>
        <p className="mt-1.5 text-[12px] text-slate-500">
          {CATEGORY_LABELS[claim.category] ?? claim.category} · 등록 {formatDate(claim.created_at)} · 마지막 확인{" "}
          {claim.last_checked_at ? formatDate(claim.last_checked_at) : "아직 없음"} · 궁금해요 {followers} · 이의{" "}
          {disputes.length}
        </p>
        {claim.post && (
          <a
            href={claim.post.raw_url}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="mt-2 block truncate text-[13px] font-semibold text-blue-600"
          >
            원래 게시물 · {claim.post.raw_url}
          </a>
        )}
        {actions && <div className="mt-3">{actions}</div>}
      </section>

      {claim.correction && (
        <CorrectionCard
          correction={claim.correction}
          sources={[
            ...new Map(
              shown
                .filter(({ evidence }) => evidence === "refutes" || evidence === "supports")
                .map(({ article }) => [article.press ?? article.domain, { press: article.press ?? article.domain, url: article.url }]),
            ).values(),
          ]}
        />
      )}

      <section className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[14px] font-bold">요약 카드</h3>
          <a
            href={cardUrl}
            download={`factalarm-${claim.id.slice(0, 8)}.png`}
            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[12px] font-semibold text-slate-700 hover:bg-slate-50"
          >
            이미지 저장
          </a>
        </div>
        <p className="mt-1 text-[12px] text-slate-500">
          {claim.hidden ? "숨긴 소문이라 학생들에게는 이 카드가 열리지 않아요." : "학생이 공유하면 이 카드가 보여요."}
        </p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={cardUrl}
          alt="요약 카드"
          width={1080}
          height={1080}
          className="mt-3 aspect-square w-full rounded-xl border border-slate-100 bg-slate-100"
        />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
        <h3 className="text-[14px] font-bold">찾은 기사 {shown.length}개</h3>
        {shown.length === 0 ? (
          <p className="mt-2 text-[13px] text-slate-500">아직 찾은 기사가 없어요.</p>
        ) : (
          <ul className="mt-2 divide-y divide-slate-100">
            {shown.map(({ article, summary, evidence, is_submitted, confidence }) => (
              <li key={article.url} className="py-3">
                <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
                  <span className={`rounded-md px-2 py-0.5 font-semibold ${RELATION[evidence].color}`}>
                    {RELATION[evidence].label}
                  </span>
                  {is_submitted && (
                    <span className="rounded-md bg-purple-100 px-2 py-0.5 font-semibold text-purple-800">학생 제출</span>
                  )}
                  <span className="text-slate-500">
                    {article.press ?? article.domain}
                    {article.published_at && ` · ${formatDate(article.published_at)}`} · 확신 {Math.round(confidence * 100)}%
                  </span>
                </div>
                <p className="mt-1 text-[14px] leading-snug break-keep text-slate-800">
                  {toPlainText(summary ?? article.title)}
                </p>
                <a
                  href={article.url}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="mt-1 block truncate text-[12px] text-blue-600"
                >
                  {article.title}
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      {disputes.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
          <h3 className="text-[14px] font-bold">이의 제기 {disputes.length}건</h3>
          <ul className="mt-2 space-y-2">
            {disputes.map((dispute) => (
              <li key={dispute.id} className="rounded-xl bg-slate-50 px-3 py-2">
                <p className="text-[12px] text-slate-500">
                  {DISPUTE_STATUS[dispute.status]} · {formatDate(dispute.created_at)}
                </p>
                <p className="mt-0.5 text-[14px] break-keep whitespace-pre-wrap text-slate-700">{dispute.reason}</p>
                {dispute.evidence_url && (
                  <a
                    href={dispute.evidence_url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="mt-1 block truncate text-[12px] font-semibold text-blue-600"
                  >
                    근거 링크 · {dispute.evidence_url}
                  </a>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
        <h3 className="text-[14px] font-bold">기록</h3>
        {timeline.length === 0 ? (
          <p className="mt-2 text-[13px] text-slate-500">아직 기록이 없어요.</p>
        ) : (
          <ol className="mt-2 space-y-1.5">
            {timeline.map((event, index) => (
              <li key={index} className="flex gap-3 text-[13px]">
                <span className="shrink-0 text-slate-400">{formatDate(event.created_at)}</span>
                <span className="break-keep text-slate-700">{event.message}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}
