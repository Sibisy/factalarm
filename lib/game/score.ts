import type { Level, Verdict } from "./types";

// 진실 혹은 거짓 채점 (순수 함수).

export type Segment = { text: string; clue?: boolean; trap?: boolean };

// 진실/거짓을 맞혔는지, 누른 곳이 단서인지로 정한다.
// 둘 다 맞으면 도달, 하나만 맞으면 가까워짐, 둘 다 아니면 아직 멀어요.
// 속기 쉬운 곳(trap)이나 아무 곳도 안 누른 것은 단서로 치지 않는다.
export function proximity(card: { truth: Verdict; segments: Segment[] }, verdict: Verdict, tapped: number | null): Level {
  const rightVerdict = verdict === card.truth;
  const rightClue = tapped !== null && card.segments[tapped]?.clue === true;
  if (rightVerdict && rightClue) return 2;
  if (rightVerdict || rightClue) return 1;
  return 0;
}

// 문제 순서를 섞어서 앞에서 count개를 고른다. random은 시험할 때 바꿔 끼운다.
export function pickRound<T>(items: readonly T[], count: number, random: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

export function indexesWhere(segments: Segment[], pick: (s: Segment) => boolean | undefined): number[] {
  return segments.flatMap((s, i) => (pick(s) ? [i] : []));
}

// 홈 "오늘의 문제": 한국 날짜가 같으면 같은 문제, 날이 바뀌면 다음 문제
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function dailyIndex(date: Date, count: number): number {
  if (count <= 0) return 0;
  const day = Math.floor((date.getTime() + KST_OFFSET_MS) / DAY_MS);
  return ((day % count) + count) % count;
}
