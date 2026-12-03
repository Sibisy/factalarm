"use client";

import Link from "next/link";
import { useRef, useState, type PointerEvent } from "react";
import { z } from "zod";
import { ensureProfile } from "@/lib/auth";
import { SIGNAL_CODES, SIGNAL_LABELS } from "@/lib/correction";
import { pickRound } from "@/lib/game/score";
import { LEVEL_LABELS, VERDICTS, type Level, type PublicCard, type Reveal, type Verdict } from "@/lib/game/types";
import { requestTitleCheck } from "@/lib/titles/client";

const ROUND_SIZE = 3;
const SWIPE_DISTANCE = 90;

const revealSchema = z.object({
  truth: z.enum(VERDICTS),
  clues: z.array(z.number()),
  traps: z.array(z.number()),
  explanation: z.string(),
  source: z.string(),
  signals: z.array(z.enum(SIGNAL_CODES)),
  level: z.union([z.literal(0), z.literal(1), z.literal(2)]),
});

async function submitAnswer(cardId: string, verdict: Verdict, tapped: number | null): Promise<Reveal> {
  await ensureProfile();
  const response = await fetch("/api/game/answer", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ cardId, verdict, tapped }),
  });
  if (!response.ok) throw new Error(`answer ${response.status}`);
  return revealSchema.parse(await response.json());
}

type Stage = "pick" | "mark" | "reveal";
type Answer = { verdict: Verdict; tapped: number | null; reveal: Reveal };

const VERDICT_STYLE: Record<Verdict, { text: string; bg: string; ring: string }> = {
  진실: { text: "text-blue-700", bg: "bg-blue-700", ring: "ring-blue-600" },
  거짓: { text: "text-red-600", bg: "bg-red-600", ring: "ring-red-600" },
};

// first: 홈의 "오늘의 문제"에서 들어오면 그 문제를 첫 문제로 낸다 (처음 한 판만)
export function TruthGame({ cards, first }: { cards: PublicCard[]; first?: string }) {
  // 문제는 시작 버튼을 누를 때 섞는다 (서버 화면과 브라우저 화면이 달라지지 않게)
  const [round, setRound] = useState<PublicCard[] | null>(null);
  const [index, setIndex] = useState(0);
  const [stage, setStage] = useState<Stage>("pick");
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [tapped, setTapped] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(false);


  function choose(value: Verdict) {
    setVerdict(value);
    setStage("mark");
  }

  async function reveal(withTap: boolean) {
    if (!round || !verdict || sending) return;
    const card = round[index];
    setSending(true);
    setError(false);
    try {
      const mark = withTap ? tapped : null;
      const result = await submitAnswer(card.id, verdict, mark);
      setTapped(mark);
      setAnswers((prev) => [...prev, { verdict, tapped: mark, reveal: result }]);
      setStage("reveal");
      requestTitleCheck();
    } catch (e) {
      console.error("채점 실패", e);
      setError(true);
    } finally {
      setSending(false);
    }
  }

  function next() {
    setIndex((i) => i + 1);
    if (round && index + 1 < round.length) {
      setStage("pick");
      setVerdict(null);
      setTapped(null);
    }
  }

  function restart() {
    const head = round === null ? cards.find((card) => card.id === first) : undefined;
    setRound(
      head
        ? [head, ...pickRound(cards.filter((card) => card !== head), ROUND_SIZE - 1)]
        : pickRound(cards, ROUND_SIZE),
    );
    setIndex(0);
    setStage("pick");
    setVerdict(null);
    setTapped(null);
    setAnswers([]);
  }

  if (!round) return <Intro onStart={restart} />;

  const finished = answers.length === round.length && index === round.length;
  const card = round[index];
  const current = answers[index];

  if (finished) return <Summary round={round} answers={answers} onRestart={restart} />;

  return (
    <div className="space-y-5">
      <header className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h1 className="text-[24px] font-bold">진실 혹은 거짓</h1>
          <span className="text-[14px] font-semibold text-slate-600">
            {index + 1} / {round.length}
          </span>
        </div>
        <div className="flex gap-1.5">
          {round.map((c, i) => (
            <span key={c.id} className={`h-1.5 flex-1 rounded-full ${i <= index ? "bg-slate-900" : "bg-slate-200"}`} />
          ))}
        </div>
        <p className="text-[14px] text-slate-600">연습용으로 지어낸 게시물이에요. 진짜인지 맞히고, 어디서 알아챘는지 골라 봐요.</p>
      </header>

      <GameCard
        key={card.id}
        card={card}
        stage={stage}
        verdict={verdict}
        tapped={tapped}
        reveal={current?.reveal ?? null}
        onSwipe={choose}
        onTap={(i) => setTapped((prev) => (prev === i ? null : i))}
      />

      {stage === "pick" && (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-3">
            {(["거짓", "진실"] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => choose(v)}
                className={`h-16 rounded-2xl text-[19px] font-bold text-white active:opacity-80 ${VERDICT_STYLE[v].bg}`}
              >
                {v}
              </button>
            ))}
          </div>
          <p className="text-center text-[13px] text-slate-500">카드를 왼쪽(거짓), 오른쪽(진실)으로 밀어도 돼요</p>
        </div>
      )}

      {stage === "mark" && verdict && (
        <div className="space-y-3">
          <p className="text-[16px] font-semibold">
            <span className={VERDICT_STYLE[verdict].text}>{verdict}</span>라고 생각한 이유가 된 곳을 글에서 한 곳 눌러 봐요
          </p>
          <button
            type="button"
            disabled={tapped === null || sending}
            onClick={() => reveal(true)}
            className="h-14 w-full rounded-2xl bg-slate-900 text-[17px] font-semibold text-white disabled:opacity-30"
          >
            {sending ? "채점하는 중" : "정답 보기"}
          </button>
          <div className="flex justify-between">
            <button
              type="button"
              onClick={() => {
                setStage("pick");
                setVerdict(null);
                setTapped(null);
              }}
              className="h-10 px-1 text-[14px] text-slate-600"
            >
              다시 고르기
            </button>
            <button type="button" disabled={sending} onClick={() => reveal(false)} className="h-10 px-1 text-[14px] text-slate-600">
              건너뛰고 정답 보기
            </button>
          </div>
          {error && <p className="text-[14px] text-red-600">채점하지 못했어요. 한 번 더 눌러 주세요.</p>}
        </div>
      )}

      {stage === "reveal" && current && (
        <Result answer={current} last={index + 1 === round.length} onNext={next} />
      )}
    </div>
  );
}

function Intro({ onStart }: { onStart: () => void }) {
  return (
    <div className="space-y-5">
      <h1 className="text-[24px] font-bold">진실 혹은 거짓</h1>
      <p className="text-[15px] leading-relaxed text-slate-600">
        SNS에서 볼 법한 게시물 {ROUND_SIZE}개가 나와요. 모두 연습용으로 지어낸 글이에요.
      </p>
      <ol className="space-y-2.5">
        {["진실인지 거짓인지 골라요", "그렇게 생각한 이유가 된 곳을 글에서 한 곳 눌러요", "정답과 단서를 보고 얼마나 가까웠는지 확인해요"].map((step, i) => (
          <li key={step} className="flex items-center gap-3 text-[15px] text-slate-700">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
              {i + 1}
            </span>
            {step}
          </li>
        ))}
      </ol>
      <button type="button" onClick={onStart} className="h-14 w-full rounded-2xl bg-blue-700 text-[17px] font-semibold text-white">
        시작하기
      </button>
    </div>
  );
}

function GameCard({
  card,
  stage,
  verdict,
  tapped,
  reveal,
  onSwipe,
  onTap,
}: {
  card: PublicCard;
  stage: Stage;
  verdict: Verdict | null;
  tapped: number | null;
  reveal: Reveal | null;
  onSwipe: (v: Verdict) => void;
  onTap: (i: number) => void;
}) {
  const start = useRef<number | null>(null);
  const [dx, setDx] = useState(0);
  const canSwipe = stage === "pick";

  function down(e: PointerEvent<HTMLDivElement>) {
    if (!canSwipe) return;
    start.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    if (start.current === null) return;
    setDx(e.clientX - start.current);
  }
  function up() {
    if (start.current === null) return;
    start.current = null;
    if (Math.abs(dx) > SWIPE_DISTANCE) onSwipe(dx > 0 ? "진실" : "거짓");
    setDx(0);
  }

  const lean = Math.min(Math.abs(dx) / SWIPE_DISTANCE, 1);
  const stamp = reveal ? reveal.truth : verdict;
  const borderClass = reveal ? (reveal.truth === "진실" ? "border-blue-600" : "border-red-600") : "border-slate-200";

  return (
    <div
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      style={{
        transform: dx ? `translateX(${dx}px) rotate(${dx / 20}deg)` : undefined,
        transition: dx ? "none" : "transform 200ms ease-out",
        touchAction: canSwipe ? "pan-y" : "auto",
      }}
      className={`relative min-h-56 rounded-3xl border-2 bg-white p-5 shadow-[0_6px_24px_rgba(15,23,42,0.08)] select-none ${borderClass} ${canSwipe ? "cursor-grab" : ""}`}
    >
      {canSwipe && dx !== 0 && (
        <span
          style={{ opacity: lean }}
          className={`absolute top-4 rounded-lg border-2 px-2.5 py-0.5 text-[18px] font-black ${
            dx > 0 ? "right-4 border-blue-600 text-blue-700" : "left-4 border-red-600 text-red-600"
          }`}
        >
          {dx > 0 ? "진실" : "거짓"}
        </span>
      )}
      {stage !== "pick" && stamp && (
        <span
          className={`absolute top-4 right-4 rotate-6 rounded-lg border-2 px-2.5 py-0.5 text-[16px] font-black ${
            stamp === "진실" ? "border-blue-600 text-blue-700" : "border-red-600 text-red-600"
          } ${reveal ? "" : "opacity-50"}`}
        >
          {reveal ? `정답 ${stamp}` : `내 답 ${stamp}`}
        </span>
      )}

      <div className="flex items-center gap-2 text-[14px] font-semibold text-slate-600">
        <span className="h-8 w-8 rounded-full bg-slate-200" aria-hidden />
        {card.from}
      </div>

      <p className="mt-4 text-[18px] leading-[1.75] font-medium text-slate-900">
        {card.segments.map((text, i) => {
          const isClue = reveal?.clues.includes(i);
          const isTrap = reveal?.traps.includes(i);
          const mine = tapped === i;
          const look = [
            "rounded px-0.5",
            isClue ? "bg-amber-200" : "",
            isTrap ? "underline decoration-slate-400 decoration-wavy underline-offset-4" : "",
            mine ? "ring-2 ring-slate-900" : "",
            stage === "mark" ? "cursor-pointer bg-slate-100 active:bg-slate-200" : "",
            stage === "mark" && mine ? "bg-slate-900 text-white" : "",
          ].join(" ");
          if (stage === "mark") {
            return (
              <button key={i} type="button" onClick={() => onTap(i)} className={`${look} my-0.5 inline text-left`}>
                {text}
              </button>
            );
          }
          return (
            <span key={i} className={look}>
              {text}
            </span>
          );
        })}
      </p>
    </div>
  );
}

function LevelMeter({ level }: { level: Level }) {
  const color = level === 2 ? "bg-blue-700" : level === 1 ? "bg-amber-400" : "bg-slate-400";
  return (
    <div className="flex gap-1.5" aria-label={LEVEL_LABELS[level]}>
      {[0, 1, 2].map((k) => (
        <span key={k} className={`h-2.5 flex-1 rounded-full ${k <= level ? color : "bg-slate-200"}`} />
      ))}
    </div>
  );
}

function Result({ answer, last, onNext }: { answer: Answer; last: boolean; onNext: () => void }) {
  const { reveal, verdict, tapped } = answer;
  const right = verdict === reveal.truth;
  const tappedClue = tapped !== null && reveal.clues.includes(tapped);
  return (
    <div className="space-y-4">
      <div className="space-y-2 rounded-2xl bg-slate-50 p-4">
        <div className="flex items-baseline justify-between">
          <b className="text-[22px]">{LEVEL_LABELS[reveal.level]}</b>
          <span className="text-[13px] text-slate-600">
            {right ? "진실/거짓 맞음" : "진실/거짓 틀림"} · {tapped === null ? "단서 안 고름" : tappedClue ? "단서 찾음" : "단서 아님"}
          </span>
        </div>
        <LevelMeter level={reveal.level} />
      </div>

      <div className="space-y-2">
        <p className="text-[16px] leading-relaxed text-slate-800">{reveal.explanation}</p>
        <p className="text-[13px] text-slate-600">확인한 곳: {reveal.source}</p>
      </div>

      {reveal.signals.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {reveal.signals.map((s) => (
            <span key={s} className="rounded-md bg-red-50 px-2 py-1 text-[13px] font-semibold text-red-700">
              {SIGNAL_LABELS[s]}
            </span>
          ))}
        </div>
      )}

      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-slate-600">
        <span>
          <span className="rounded bg-amber-200 px-1 text-slate-800">단서</span> 진실/거짓을 가려 주는 곳
        </span>
        <span>
          <span className="underline decoration-slate-400 decoration-wavy underline-offset-4">속기 쉬운 곳</span> 눈에 띄지만 근거는 아닌 곳
        </span>
      </p>

      <button type="button" onClick={onNext} className="h-14 w-full rounded-2xl bg-slate-900 text-[17px] font-semibold text-white">
        {last ? "결과 보기" : "다음 카드"}
      </button>
    </div>
  );
}

function Summary({ round, answers, onRestart }: { round: PublicCard[]; answers: Answer[]; onRestart: () => void }) {
  const count = (level: Level) => answers.filter((a) => a.reveal.level === level).length;
  return (
    <div className="space-y-5">
      <h1 className="text-[24px] font-bold">오늘의 진실 근접도</h1>
      <div className="grid grid-cols-3 gap-2">
        {([2, 1, 0] as const).map((level) => (
          <div key={level} className="rounded-2xl bg-slate-50 p-3 text-center">
            <p className="text-[13px] text-slate-600">{LEVEL_LABELS[level]}</p>
            <p className="text-[26px] font-bold">{count(level)}</p>
          </div>
        ))}
      </div>
      <ul className="space-y-2">
        {round.map((card, i) => {
          const a = answers[i];
          return (
            <li key={card.id} className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3">
              <span
                className={`shrink-0 rounded-md px-2 py-0.5 text-[13px] font-bold text-white ${VERDICT_STYLE[a.reveal.truth].bg}`}
              >
                {a.reveal.truth}
              </span>
              <span className="min-w-0 flex-1 truncate text-[14px] text-slate-700">{card.segments.join("")}</span>
              <span className="shrink-0 text-[13px] font-semibold text-slate-600">{LEVEL_LABELS[a.reveal.level]}</span>
            </li>
          );
        })}
      </ul>
      <button type="button" onClick={onRestart} className="h-14 w-full rounded-2xl bg-blue-700 text-[17px] font-semibold text-white">
        새 카드로 다시
      </button>
      <Link href="/titles" className="block text-center text-[14px] text-slate-600">
        칭호 도감 보기
      </Link>
    </div>
  );
}
