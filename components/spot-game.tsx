"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ensureProfile } from "@/lib/auth";
import { CIRCLED, diffIndexes, spotProgress, type Spot } from "@/lib/spot";
import { getStageText, type Stage } from "@/lib/stage-labels";
import { logActivity, requestTitleCheck } from "@/lib/titles/client";
import { StageBadge } from "./stage-badge";

// 틀린 그림 찾기 카드뉴스 (3장). 설계: docs/SPOT.md
// 1장: 돌던 소문과 기사 내용을 나란히 놓고 다른 곳 찾기 / 2장: 정답과 결론 / 3장: 공유

async function reportClear(claimId: string) {
  try {
    await ensureProfile();
    const response = await fetch(`/api/claims/${claimId}/spot`, { method: "POST" });
    if (response.ok) requestTitleCheck();
  } catch (error) {
    console.error("틀린 그림 찾기 기록 실패", error);
  }
}

export function SpotButton({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 text-[16px] font-bold text-white active:bg-slate-700"
    >
      <span aria-hidden className="text-[18px]">
        ◐
      </span>
      틀린 그림 찾기로 보기
    </button>
  );
}

export function SpotGame({
  claimId,
  stage,
  spot,
  pressName,
  onClose,
}: {
  claimId: string;
  stage: Stage;
  spot: Spot;
  pressName: (press: string) => string;
  onClose: () => void;
}) {
  const [found, setFound] = useState<number[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [same, setSame] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const [shareState, setShareState] = useState<"idle" | "copied" | "failed">("idle");
  const pager = useRef<HTMLDivElement>(null);
  const reported = useRef(false);

  const total = diffIndexes(spot).length;
  const { numbers, done } = spotProgress(spot, found);
  const finished = done || revealed;

  // 정답 보기 없이 다 찾았을 때만 기록한다 (돋보기 칭호)
  useEffect(() => {
    if (done && !revealed && !reported.current) {
      reported.current = true;
      void reportClear(claimId);
    }
  }, [done, revealed, claimId]);

  // 열려 있는 동안 뒤 화면이 같이 스크롤되지 않게
  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = before;
    };
  }, []);

  function tap(index: number) {
    if (finished) return;
    if (spot.rows[index].differs) {
      setFound((current) => (current.includes(index) ? current : [...current, index]));
    } else {
      setSame(index);
      setTimeout(() => setSame((current) => (current === index ? null : current)), 900);
    }
  }

  function goTo(next: number) {
    const box = pager.current;
    if (!box) return;
    const target = Math.max(0, Math.min(2, next));
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    box.scrollTo({ left: target * box.clientWidth, behavior: reduce ? "auto" : "smooth" });
    setPage(target);
  }

  async function share() {
    const url = `${location.origin}/claims/${claimId}?spot=1`;
    // 결론을 먼저 쓰고, 정답은 넣지 않는다 (친구가 직접 풀어 보게)
    const text = `[틀린 그림 찾기] 결론: ${getStageText(stage)}\n같은 소식, 다른 곳 ${total}군데. 직접 찾아 보세요.`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "팩트알림 틀린 그림 찾기", text, url });
        logActivity("share_claim", claimId);
      } else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        logActivity("copy_link");
        setShareState("copied");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      console.error("틀린 그림 찾기 공유 실패", error);
      setShareState("failed");
    }
  }

  const row = (index: number, side: "rumor" | "actual") => {
    const item = spot.rows[index];
    // 번호는 위에서부터 ①②③ (2장과 같게)
    const hit = item.differs && (revealed || numbers.has(index));
    const number = diffIndexes(spot).indexOf(index) + 1;
    return (
      <button
        key={index}
        type="button"
        onClick={() => tap(index)}
        className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
          hit
            ? side === "rumor"
              ? "bg-rose-600 text-white"
              : "bg-blue-700 text-white"
            : same === index
              ? "bg-slate-200 text-slate-800"
              : "bg-white text-slate-900 active:bg-slate-100"
        }`}
      >
        <span className={`w-16 shrink-0 text-[12px] font-semibold ${hit ? "text-white/80" : "text-slate-500"}`}>
          {item.label}
        </span>
        <span className="min-w-0 flex-1 text-[15px] leading-snug font-semibold">
          {same === index ? "여긴 같아요" : side === "rumor" ? item.rumor : item.actual}
        </span>
        {hit && <span className="shrink-0 text-[18px] font-bold">{CIRCLED[number - 1]}</span>}
      </button>
    );
  };

  const indexes = spot.rows.map((_, index) => index);
  const diffRows = diffIndexes(spot);

  // 상세 화면을 감싼 요소의 쌓임 순서에 갇히지 않게 body에 바로 붙인다 (아래 메뉴바가 덮지 않게)
  return createPortal(
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-100" role="dialog" aria-modal aria-label="틀린 그림 찾기">
      <div className="flex items-center justify-between bg-white px-4 py-3 shadow-sm">
        <button type="button" onClick={onClose} className="rounded-lg px-2 py-1 text-[15px] font-semibold text-slate-600">
          닫기
        </button>
        <span className="text-[15px] font-bold">틀린 그림 찾기</span>
        <span className="w-12 text-right text-[13px] font-semibold text-slate-500 tabular-nums">
          {numbers.size}/{total}
        </span>
      </div>

      <div
        ref={pager}
        onScroll={(event) => {
          const box = event.currentTarget;
          const next = Math.round(box.scrollLeft / Math.max(1, box.clientWidth));
          if (next !== page) setPage(next);
        }}
        className="flex flex-1 snap-x snap-mandatory overflow-x-auto overflow-y-hidden [scrollbar-width:none]"
      >
        {/* 1장: 찾기 */}
        <section aria-label="1장: 틀린 그림 찾기" className="w-full shrink-0 snap-start overflow-y-auto px-4 py-5">
          <div className="mx-auto max-w-md space-y-4">
            <h2 className="text-[24px] leading-tight font-bold text-slate-900">
              같은 소식,
              <br />
              다른 곳 {total}군데
            </h2>
            <p className="text-[14px] text-slate-600">소문 쪽에서 기사와 다른 줄을 눌러 보세요.</p>

            <div className="space-y-1.5 rounded-2xl bg-rose-50 p-2.5">
              <p className="px-1 text-[13px] font-bold text-rose-700">돌던 소문</p>
              {indexes.map((index) => row(index, "rumor"))}
            </div>
            <div className="space-y-1.5 rounded-2xl bg-blue-50 p-2.5">
              <p className="px-1 text-[13px] font-bold text-blue-800">기사로 확인한 내용</p>
              {indexes.map((index) => row(index, "actual"))}
            </div>

            {finished ? (
              <div className="rounded-2xl bg-slate-900 px-4 py-4 text-white">
                <p className="text-[16px] font-bold">{revealed && !done ? "정답을 펼쳤어요" : "다 찾았어요!"}</p>
                <button type="button" onClick={() => goTo(1)} className="mt-2 h-11 w-full rounded-xl bg-white text-[15px] font-bold text-slate-900">
                  정답과 결론 보기 →
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setRevealed(true)}
                className="h-11 w-full rounded-xl border border-slate-300 bg-white text-[14px] font-semibold text-slate-600"
              >
                못 찾겠어요 · 정답 보기
              </button>
            )}
          </div>
        </section>

        {/* 2장: 정답과 결론 */}
        <section aria-label="2장: 정답과 결론" className="w-full shrink-0 snap-start overflow-y-auto px-4 py-5">
          <div className="mx-auto max-w-md space-y-4">
            <div className="rounded-2xl bg-white p-4">
              <p className="text-[13px] font-semibold text-slate-500">결론</p>
              <div className="mt-1.5">
                <StageBadge stage={stage} />
              </div>
            </div>
            {finished ? (
              diffRows.map((index, order) => {
                const item = spot.rows[index];
                return (
                  <div key={index} className="space-y-2 rounded-2xl bg-white p-4">
                    <p className="text-[15px] font-bold text-slate-900">
                      {CIRCLED[order]} {item.label}
                    </p>
                    <p className="text-[15px] font-semibold text-rose-700">✕ {item.rumor}</p>
                    <p className="text-[15px] font-semibold text-blue-800">✓ {item.actual}</p>
                    <p className="text-[14px] text-slate-700">{item.why}</p>
                    <p className="text-[12px] text-slate-500">근거: {item.sources.map(pressName).join(", ")}</p>
                  </div>
                );
              })
            ) : (
              <p className="rounded-2xl bg-white px-4 py-6 text-center text-[14px] text-slate-500">
                1장에서 다 찾거나 정답 보기를 누르면 여기 나와요.
              </p>
            )}
          </div>
        </section>

        {/* 3장: 공유 */}
        <section aria-label="3장: 공유하기" className="w-full shrink-0 snap-start overflow-y-auto px-4 py-5">
          <div className="mx-auto max-w-md space-y-4">
            <h2 className="text-[20px] font-bold text-slate-900">친구에게 풀어 보게 하기</h2>
            <ul className="space-y-2 rounded-2xl bg-white p-4 text-[14px] text-slate-700">
              <li>✓ 결론이 소문보다 먼저 나와요</li>
              <li>✓ 정답은 보내지 않아요. 친구가 직접 찾아요</li>
              <li>✓ 처음 올린 사람을 탓하는 말은 넣지 않아요</li>
            </ul>
            <button
              type="button"
              onClick={share}
              className="h-14 w-full rounded-2xl bg-blue-700 text-[16px] font-bold text-white active:bg-blue-800"
            >
              틀린 그림 찾기 보내기
            </button>
            {shareState === "copied" && <p className="text-[14px] text-slate-600">링크를 복사했어요. 친구에게 붙여 넣어 보내세요.</p>}
            {shareState === "failed" && <p className="text-[14px] text-red-600">보내지 못했어요. 다시 눌러 주세요.</p>}
          </div>
        </section>
      </div>

      <div className="flex items-center justify-center gap-4 bg-white py-3">
        <button type="button" onClick={() => goTo(page - 1)} aria-label="이전 장" className="h-9 w-9 rounded-full text-[20px] text-slate-500 disabled:opacity-30" disabled={page === 0}>
          ‹
        </button>
        {[0, 1, 2].map((dot) => (
          <span key={dot} className={`h-2 rounded-full transition-all ${page === dot ? "w-5 bg-slate-900" : "w-2 bg-slate-300"}`} />
        ))}
        <button type="button" onClick={() => goTo(page + 1)} aria-label="다음 장" className="h-9 w-9 rounded-full text-[20px] text-slate-500 disabled:opacity-30" disabled={page === 2}>
          ›
        </button>
      </div>
    </div>,
    document.body,
  );
}
