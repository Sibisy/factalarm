import { getAgeInDays } from "./schedule";

export type EvidenceRelation = "refutes" | "supports" | "pending";
export type EvidenceCounts = Record<EvidenceRelation, number>;

// 독립 출처(묶음)마다 어떤 보도가 있었는지 센다. 한 묶음 안에 같은 관계가 여러 건이어도 1곳으로 센다.
export function countEvidenceSources(clusters: { relation: EvidenceRelation }[][]): EvidenceCounts {
  const counts: EvidenceCounts = { refutes: 0, supports: 0, pending: 0 };
  for (const cluster of clusters) {
    for (const relation of new Set(cluster.map((article) => article.relation))) counts[relation] += 1;
  }
  return counts;
}

// 막대 그래프에서 각 칸이 차지할 비율(%)을 구한다. 합이 0이면 모두 0이다.
export function getEvidenceShares(counts: EvidenceCounts): EvidenceCounts {
  const total = counts.refutes + counts.supports + counts.pending;
  if (total === 0) return { refutes: 0, supports: 0, pending: 0 };
  return {
    refutes: (counts.refutes / total) * 100,
    supports: (counts.supports / total) * 100,
    pending: (counts.pending / total) * 100,
  };
}

// 등록한 날을 1일째로 센다.
export function getTrackingDay(createdAt: Date, at: Date): number {
  return Math.max(getAgeInDays(createdAt, at), 0) + 1;
}

// 언론사 가리기: 처음 나온 순서대로 "언론사 A", "언론사 B"… 로 바꾼다. 같은 언론사는 같은 이름이 된다.
export function getPressAliases(presses: string[]): Map<string, string> {
  const aliases = new Map<string, string>();
  for (const press of presses) {
    if (aliases.has(press)) continue;
    aliases.set(press, `언론사 ${toLetters(aliases.size)}`);
  }
  return aliases;
}

// 0 → A, 25 → Z, 26 → AA
function toLetters(index: number): string {
  let result = "";
  let n = index + 1;
  while (n > 0) {
    const rest = (n - 1) % 26;
    result = String.fromCharCode(65 + rest) + result;
    n = Math.floor((n - 1) / 26);
  }
  return result;
}
