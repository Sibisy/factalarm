import type { SignalCode } from "../correction";

// 진실 혹은 거짓 게임에서 화면과 서버가 함께 쓰는 타입. 정답은 여기 없다.

export const VERDICTS = ["진실", "거짓"] as const;
export type Verdict = (typeof VERDICTS)[number];

// 0 아직 멀어요, 1 가까워짐, 2 도달
export type Level = 0 | 1 | 2;
export const LEVEL_LABELS: Record<Level, string> = { 0: "아직 멀어요", 1: "가까워짐", 2: "도달" };

// 화면에 먼저 보내는 문제 (정답·단서 표시 없음)
export type PublicCard = { id: string; from: string; segments: string[] };

// 답을 낸 뒤 서버가 돌려주는 정답
export type Reveal = {
  truth: Verdict;
  clues: number[];
  traps: number[];
  explanation: string;
  source: string;
  signals: SignalCode[];
  level: Level;
};
