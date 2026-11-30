import { getPartLabel, type Breakdown } from "./breakdown";
import type { Correction } from "./correction";
import { toPlainText } from "./plain-text";

// 공유용 요약 카드에 들어갈 글. 카드가 넘치지 않게 길이를 자른다.

const MAX_CLAIM_LENGTH = 70;
const MAX_SUMMARY_LENGTH = 120;
const MAX_PARTS = 3;

export function truncate(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

// 문장 단위로 잘라서 중간에 끊기지 않게 한다. 첫 문장이 너무 길면 글자 수로 자른다.
export function takeSentences(text: string, max: number): string {
  const sentences = toPlainText(text).match(/[^.!?。]+[.!?。]?/g) ?? [];
  let result = "";
  for (const sentence of sentences.map((item) => item.trim())) {
    const next = result ? `${result} ${sentence}` : sentence;
    if (next.length > max) break;
    result = next;
  }
  return result || truncate(text, max);
}

export type CardSummary =
  | { kind: "text"; heading: string; text: string }
  | { kind: "parts"; heading: string; parts: { text: string; label: string }[] }
  | { kind: "empty"; heading: string; text: string };

export function getCardSummary({
  correction,
  breakdown,
}: {
  correction: Correction | null;
  breakdown: Breakdown | null;
}): CardSummary {
  if (correction) {
    return {
      kind: "text",
      heading: "기사로 보면 실제로는",
      text: takeSentences(correction.explanation, MAX_SUMMARY_LENGTH),
    };
  }
  if (breakdown && breakdown.parts.length > 0) {
    return {
      kind: "parts",
      heading: "이미 나온 기사와 맞춰 보면",
      parts: breakdown.parts.slice(0, MAX_PARTS).map((part) => ({
        text: truncate(part.text, 28),
        label: getPartLabel(part),
      })),
    };
  }
  return {
    kind: "empty",
    heading: "기사로 보면",
    text: "아직 확인된 기사가 없어요. 새 기사가 나오면 알려드려요.",
  };
}

export function getCardClaimText(text: string): string {
  return truncate(text, MAX_CLAIM_LENGTH);
}
