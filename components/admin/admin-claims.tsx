"use client";

import { AdminClaimDetailPanel } from "./admin-claim-detail";
import { useState, type FormEvent } from "react";
import type { AdminClaim } from "@/lib/admin-server";
import { CATEGORIES } from "@/lib/categories";
import { toKstDate } from "@/lib/admin-stats";
import { formatDate } from "@/lib/format";
import { StageBadge } from "../stage-badge";
import type { ClaimFilter } from "./admin-nav";
import { adminPost, Loading, useAdminData } from "./use-admin-data";
import { lockMessage } from "@/lib/admin-roles";
import { LockIcon } from "./admin-lock";
import { BlockButton } from "./block-button";

const CATEGORY_LABELS: Record<string, string> = Object.fromEntries(
  CATEGORIES.map(({ value, label }) => [value, label]),
);

const SMALL_BUTTON =
  "h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-[12px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50";

// canModerate: 숨기기·테스트 표시는 일반 관리자 이상 (서브 관리자는 자물쇠)
export function AdminClaims({
  canModerate,
  filter,
  onClearFilter,
}: {
  canModerate: boolean;
  filter?: ClaimFilter;
  onClearFilter: () => void;
}) {
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const { state, reload } = useAdminData<AdminClaim[]>(`/api/admin/claims?q=${encodeURIComponent(search)}`);
  const [working, setWorking] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  // 대시보드에서 넘어왔으면 통계와 같게 테스트 소문은 빼고 보여준다.
  const [showTest, setShowTest] = useState(!filter);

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

  const actions = (claim: AdminClaim) => (
    <div className="flex gap-1.5">
      <button
        type="button"
        disabled={working === claim.id || !canModerate}
        title={canModerate ? undefined : lockMessage("general")}
        onClick={() =>
          run(
            claim.id,
            () => adminPost(`/api/admin/claims/${claim.id}`, { hidden: !claim.hidden }),
            claim.hidden ? "다시 보이게 했어요." : "숨겼어요. 등록한 학생과 팔로우한 학생에게만 보여요.",
          )
        }
        className={SMALL_BUTTON}
      >
        {!canModerate && <LockIcon className="mr-1 h-3 w-3" />}
        {claim.hidden ? "보이기" : "숨기기"}
      </button>
      <button
        type="button"
        disabled={working === claim.id || !canModerate}
        title={canModerate ? undefined : lockMessage("general")}
        onClick={() =>
          run(
            claim.id,
            () => adminPost(`/api/admin/claims/${claim.id}`, { isTest: !claim.is_test }),
            claim.is_test ? "실제 소문으로 바꿨어요. 통계에 들어가요." : "테스트로 표시했어요. 통계에서 빠져요.",
          )
        }
        className={SMALL_BUTTON}
      >
        {!canModerate && <LockIcon className="mr-1 h-3 w-3" />}
        {claim.is_test ? "실제로" : "테스트"}
      </button>
      <button
        type="button"
        disabled={working === claim.id}
        onClick={() => run(claim.id, () => adminPost(`/api/admin/claims/${claim.id}/recheck`), "다시 검색했어요.")}
        className={SMALL_BUTTON}
      >
        {working === claim.id ? "처리 중" : "다시 검색"}
      </button>
      <BlockButton
        target={{ claimId: claim.id }}
        label="올린 사람 차단"
        canModerate={canModerate}
        onDone={(text) => {
          setMessage(text);
          reload();
        }}
      />
    </div>
  );

  const visible = state.status === "ready" ? applyFilter(state.data, showTest, filter) : [];

  return (
    <div className="space-y-3">
      {filter && (
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-blue-600 px-3 py-1.5 text-[13px] font-semibold text-white">{filter.label}</span>
          <button type="button" onClick={onClearFilter} className="text-[13px] font-semibold text-slate-500 hover:underline">
            걸러보기 지우기
          </button>
        </div>
      )}
      <form onSubmit={handleSearch} className="flex max-w-lg gap-2">
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="소문 내용으로 찾기"
          maxLength={50}
          className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-4 text-[15px] outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button type="submit" className="h-11 rounded-xl bg-slate-900 px-5 text-[14px] font-semibold text-white">
          찾기
        </button>
      </form>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-[13px] text-slate-600">
          <input type="checkbox" checked={showTest} onChange={(event) => setShowTest(event.target.checked)} />
          테스트 소문도 보기
        </label>
        <a
          href="/api/admin/export"
          download
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[13px] font-semibold text-slate-700 hover:bg-slate-50"
        >
          엑셀(CSV)로 내려받기
        </a>
      </div>
      {message && (
        <p role="status" className="rounded-xl bg-blue-50 px-4 py-2 text-[13px] text-blue-800">
          {message}
        </p>
      )}

      {state.status !== "ready" ? (
        <Loading state={state} />
      ) : visible.length === 0 ? (
        <p className="rounded-xl bg-white px-4 py-3 text-[14px] text-slate-600">찾은 소문이 없어요.</p>
      ) : (
        <>
          {/* 컴퓨터: 표 */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white md:block">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-slate-50 text-[12px] text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">소문</th>
                  <th className="px-3 py-2.5 font-semibold">단계</th>
                  <th className="px-3 py-2.5 font-semibold">분야</th>
                  <th className="px-3 py-2.5 font-semibold">등록일</th>
                  <th className="px-3 py-2.5 text-right font-semibold">궁금해요</th>
                  <th className="px-3 py-2.5 text-right font-semibold">이의</th>
                  <th className="px-4 py-2.5 font-semibold">관리</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((claim) => (
                  <tr key={claim.id} className={claim.hidden ? "bg-slate-50 text-slate-400" : ""}>
                    <td className="max-w-xs px-4 py-3">
                      <button type="button" onClick={() => setOpenId(claim.id)} className="line-clamp-2 text-left font-semibold hover:underline">
                        {claim.hidden && (
                          <span className="mr-1.5 rounded bg-slate-800 px-1.5 py-0.5 text-[11px] text-white">숨김</span>
                        )}
                        {claim.is_test && (
                          <span className="mr-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[11px] text-amber-800">테스트</span>
                        )}
                        {claim.text}
                      </button>
                    </td>
                    <td className="px-3 py-3">
                      <StageBadge stage={claim.stage} />
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">{CATEGORY_LABELS[claim.category] ?? claim.category}</td>
                    <td className="px-3 py-3 whitespace-nowrap">{formatDate(claim.created_at)}</td>
                    <td className="px-3 py-3 text-right">{claim.followers}</td>
                    <td className={`px-3 py-3 text-right ${claim.disputes ? "font-bold text-red-500" : ""}`}>
                      {claim.disputes}
                    </td>
                    <td className="px-4 py-3">{actions(claim)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 폰: 카드 */}
          <ul className="space-y-3 md:hidden">
            {visible.map((claim) => (
              <li key={claim.id} className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  <StageBadge stage={claim.stage} />
                  {claim.hidden && (
                    <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[12px] font-semibold text-white">숨김</span>
                  )}
                  {claim.is_test && (
                    <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[12px] font-semibold text-amber-800">테스트</span>
                  )}
                </div>
                <button type="button" onClick={() => setOpenId(claim.id)} className="mt-2 block text-left text-[15px] leading-snug font-semibold">
                  {claim.text}
                </button>
                <p className="mt-1 text-[12px] text-slate-500">
                  {CATEGORY_LABELS[claim.category] ?? claim.category} · {formatDate(claim.created_at)} · 궁금해요{" "}
                  {claim.followers} · 이의 {claim.disputes}
                </p>
                <div className="mt-3">{actions(claim)}</div>
              </li>
            ))}
          </ul>
        </>
      )}

      {openId && (
        <AdminClaimDetailPanel
          claimId={openId}
          onClose={() => setOpenId(null)}
          actions={(() => {
            const claim = state.status === "ready" ? state.data.find(({ id }) => id === openId) : undefined;
            return claim ? actions(claim) : undefined;
          })()}
        />
      )}
    </div>
  );
}

function applyFilter(claims: AdminClaim[], showTest: boolean, filter?: ClaimFilter): AdminClaim[] {
  const result = claims.filter(
    (claim) =>
      (showTest || !claim.is_test) &&
      (!filter?.stage || claim.stage === filter.stage) &&
      (!filter?.category || claim.category === filter.category) &&
      (!filter?.date || toKstDate(claim.created_at) === filter.date) &&
      (filter?.hidden === undefined || claim.hidden === filter.hidden),
  );
  return filter?.sort === "followers" ? [...result].sort((a, b) => b.followers - a.followers) : result;
}
