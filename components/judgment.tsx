"use client";

import { useEffect, useState } from "react";
import { SIGNAL_CODES, SIGNAL_LABELS, type SignalCode } from "@/lib/correction";
import { VERDICT_CODES, VERDICT_LABELS, type JudgmentInput, type Outcome, type VerdictCode } from "@/lib/judgment";
import { deleteAllJudgments, getJudgmentState, saveJudgment, type JudgmentState } from "@/lib/judgment-client";
import { getStageText, type Stage } from "@/lib/stage-labels";

// 내 판단 먼저 남기기: 아래에서 올라오는 판단 창과 상세 화면의 판단 카드. 설계는 docs/JUDGMENT.md

const VERDICT_STYLE: Record<VerdictCode, string> = {
  true: "bg-blue-700 text-white",
  false: "bg-red-600 text-white",
  unsure: "bg-slate-700 text-white",
};

// 받침이 있으면 "을", 없으면 "를"
function objectParticle(word: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return "을";
  return code % 28 === 0 ? "를" : "을";
}

function LockIcon() {
  return (
    <svg viewBox="0 0 16 16" className="inline h-3.5 w-3.5 align-[-2px]" aria-hidden>
      <rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor" />
      <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

// 판단 창. onDone(null)이면 건너뛴 것.
export function JudgmentSheet({
  title = "결과 보기 전에 내 생각 먼저",
  working,
  onDone,
}: {
  title?: string;
  working: boolean;
  onDone: (input: JudgmentInput | null) => void;
}) {
  const [verdict, setVerdict] = useState<VerdictCode | null>(null);
  const [signals, setSignals] = useState<SignalCode[]>([]);

  function toggle(signal: SignalCode) {
    setSignals((list) => (list.includes(signal) ? list.filter((s) => s !== signal) : [...list, signal]));
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40" role="dialog" aria-modal="true" aria-label={title}>
      <div className="w-full max-w-md space-y-5 rounded-t-3xl bg-white px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div>
          <h2 className="text-[20px] font-bold">{title}</h2>
          <p className="mt-1 text-[14px] text-slate-600">결과가 나오면 내 생각과 비교해 줄게요. 10초면 돼요.</p>
        </div>

        <div className="space-y-2">
          <p className="text-[15px] font-semibold">지금 내 생각은?</p>
          <div className="grid grid-cols-3 gap-2">
            {VERDICT_CODES.map((code) => (
              <button
                key={code}
                type="button"
                aria-pressed={verdict === code}
                onClick={() => setVerdict(code)}
                className={`h-12 rounded-xl text-[15px] font-bold ${verdict === code ? VERDICT_STYLE[code] : "bg-slate-100 text-slate-700"}`}
              >
                {VERDICT_LABELS[code]}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-[15px] font-semibold">
            수상한 점 <span className="font-normal text-slate-500">(골라도 되고 안 골라도 돼요)</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {SIGNAL_CODES.map((code) => {
              const on = signals.includes(code);
              return (
                <button
                  key={code}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(code)}
                  className={`rounded-full px-3 py-1.5 text-[14px] font-semibold ${on ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"}`}
                >
                  {SIGNAL_LABELS[code]}
                </button>
              );
            })}
          </div>
        </div>

        <p className="text-[13px] text-slate-600">
          <LockIcon /> 남기면 잠겨서 고칠 수 없어요. 내 판단은 다른 사람에게 보이지 않아요.
        </p>

        <div className="grid grid-cols-[1fr_2fr] gap-2">
          <button
            type="button"
            disabled={working}
            onClick={() => onDone(null)}
            className="h-14 rounded-2xl bg-slate-100 text-[16px] font-semibold text-slate-600 disabled:opacity-50"
          >
            건너뛰기
          </button>
          <button
            type="button"
            disabled={!verdict || working}
            onClick={() => verdict && onDone({ verdict, signals })}
            className="h-14 rounded-2xl bg-blue-700 text-[16px] font-semibold text-white disabled:opacity-30"
          >
            {working ? "남기는 중" : "판단 남기기"}
          </button>
        </div>
      </div>
    </div>
  );
}

const OUTCOME_TEXT: Record<Exclude<Outcome, "pending">, { headline: string; color: string }> = {
  same: { headline: "결과와 같은 방향이었어요", color: "text-blue-700" },
  different: { headline: "결과와 다른 방향이었어요", color: "text-slate-900" },
  unsure: { headline: "모르겠어를 골랐어요", color: "text-slate-900" },
  mixed: { headline: "보도가 엇갈려서 아직 비교할 수 없어요", color: "text-slate-900" },
};

function SignalTags({ list, tone }: { list: SignalCode[]; tone: "caught" | "missed" | "mine" }) {
  const look = tone === "caught" ? "bg-blue-50 text-blue-700" : tone === "missed" ? "bg-red-50 text-red-700" : "bg-slate-100 text-slate-700";
  return (
    <div className="flex flex-wrap gap-1.5">
      {list.map((s) => (
        <span key={s} className={`rounded-md px-2 py-1 text-[13px] font-semibold ${look}`}>
          {SIGNAL_LABELS[s]}
        </span>
      ))}
    </div>
  );
}

// 상세 화면의 내 판단 카드 (궁금해요를 누른 사람만)
export function JudgmentSection({ claimId, stage, version }: { claimId: string; stage: Stage; version: number }) {
  const [state, setState] = useState<JudgmentState | null>(null);
  const [sheet, setSheet] = useState(false);
  const [working, setWorking] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let alive = true;
    getJudgmentState(claimId)
      .then((next) => alive && setState(next))
      .catch((error) => {
        console.error("내 판단 불러오기 실패", error);
        if (alive) setState(null);
      });
    return () => {
      alive = false;
    };
  }, [claimId, version, reload]);

  async function done(input: JudgmentInput | null) {
    if (!input) {
      setSheet(false);
      return;
    }
    setWorking(true);
    try {
      await saveJudgment(claimId, input);
    } catch (error) {
      console.error("판단 저장 실패", error);
    } finally {
      setWorking(false);
      setSheet(false);
      setReload((n) => n + 1);
    }
  }

  if (!state) return null;
  const judgment = state.judgment;

  if (!judgment) {
    if (!state.canJudge) return null;
    return (
      <>
        <button
          type="button"
          onClick={() => setSheet(true)}
          className="flex w-full items-center justify-between rounded-2xl border border-slate-200 px-4 py-3.5 text-left"
        >
          <span>
            <span className="block text-[15px] font-bold">내 판단 먼저 남기기</span>
            <span className="block text-[13px] text-slate-600">결과가 나오면 내 생각과 비교해 줄게요</span>
          </span>
          <span aria-hidden className="text-[20px] font-bold text-slate-500">›</span>
        </button>
        {sheet && <JudgmentSheet working={working} onDone={done} />}
      </>
    );
  }

  const { comparison } = judgment;
  const mine = (
    <p className="text-[14px] text-slate-600">
      <LockIcon /> 처음 내 판단 <b className="text-slate-900">{VERDICT_LABELS[judgment.verdict]}</b>
      {comparison.outcome !== "pending" && (
        <>
          {" "}
          → 결과 <b className="text-slate-900">{getStageText(stage)}</b>
        </>
      )}
    </p>
  );

  if (comparison.outcome === "pending") {
    return (
      <section className="space-y-2 rounded-2xl bg-slate-50 p-4">
        <h2 className="text-[16px] font-bold">내 판단</h2>
        {mine}
        {judgment.signals.length > 0 && <SignalTags list={judgment.signals} tone="mine" />}
        <p className="text-[13px] text-slate-600">결과가 나오면 내 생각과 비교해 줄게요.</p>
      </section>
    );
  }

  const text = OUTCOME_TEXT[comparison.outcome];
  const hasSignals = comparison.caught.length + comparison.missed.length > 0;
  return (
    <section className="space-y-3 rounded-2xl bg-slate-50 p-4">
      <div>
        <p className="text-[12px] font-semibold text-slate-600">내 판단 대조</p>
        <h2 className={`text-[19px] font-bold ${text.color}`}>{text.headline}</h2>
      </div>
      {mine}
      {judgment.grown.map((s) => (
        <p key={s} className="rounded-xl bg-blue-700 px-3 py-2 text-[14px] font-semibold text-white">
          지난번에 놓친 &lsquo;{SIGNAL_LABELS[s]}&rsquo;{objectParticle(SIGNAL_LABELS[s])} 이번엔 먼저 잡았어요
        </p>
      ))}
      {hasSignals && (
        <div className="space-y-2">
          {comparison.caught.length > 0 && (
            <div className="space-y-1">
              <p className="text-[13px] font-semibold text-slate-600">잡은 특징</p>
              <SignalTags list={comparison.caught} tone="caught" />
            </div>
          )}
          {comparison.missed.length > 0 && (
            <div className="space-y-1">
              <p className="text-[13px] font-semibold text-slate-600">놓친 특징</p>
              <SignalTags list={comparison.missed} tone="missed" />
            </div>
          )}
          <p className="text-[12px] text-slate-500">바로잡기 카드에 나온 특징과 비교했어요</p>
        </div>
      )}
    </section>
  );
}

// 내 정보 화면: 내 판단 기록 모두 지우기 (한 번 더 확인)
export function JudgmentReset() {
  const [confirming, setConfirming] = useState(false);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function run() {
    setWorking(true);
    setMessage(null);
    try {
      const deleted = await deleteAllJudgments();
      setMessage(deleted ? `판단 기록 ${deleted}개를 지웠어요.` : "지울 판단 기록이 없어요.");
    } catch (error) {
      console.error("판단 기록 지우기 실패", error);
      setMessage("지우지 못했어요. 조금 있다가 다시 해 주세요.");
    } finally {
      setWorking(false);
      setConfirming(false);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-100 p-4">
      <h2 className="text-[16px] font-bold">내 판단 기록 지우기</h2>
      <p className="mt-1 text-[13px] text-slate-600">
        결과 보기 전에 남긴 내 판단과 대조 기록을 모두 지워요. 이미 받은 칭호는 그대로 있어요.
      </p>
      {confirming ? (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setConfirming(false)} className="h-12 rounded-xl bg-slate-100 text-[15px] font-semibold text-slate-700">
            취소
          </button>
          <button
            type="button"
            disabled={working}
            onClick={run}
            className="h-12 rounded-xl bg-red-600 text-[15px] font-semibold text-white disabled:opacity-50"
          >
            {working ? "지우는 중" : "정말 지우기"}
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="mt-3 h-12 w-full rounded-xl bg-slate-100 text-[15px] font-semibold text-slate-800 active:bg-slate-200"
        >
          모두 지우기
        </button>
      )}
      {message && <p className="mt-2 text-[13px] text-slate-600">{message}</p>}
    </section>
  );
}
