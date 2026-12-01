// 관리자 통계 계산 (순수 함수)

const DAY_MS = 24 * 60 * 60 * 1000;
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

export function countBy<T>(items: T[], key: (item: T) => string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of items) {
    const k = key(item);
    counts[k] = (counts[k] ?? 0) + 1;
  }
  return counts;
}

// 많은 것부터 위에서 n개
export function topEntries(counts: Record<string, number>, n: number): [string, number][] {
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, n);
}

export function toKstDate(value: string | Date): string {
  return new Date(new Date(value).getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);
}

// 오늘(한국 시간)까지 최근 days일 동안 날짜별 개수. 오래된 날부터.
export function dailyCounts(dates: string[], days: number, now: Date): { date: string; count: number }[] {
  const counts = countBy(dates, toKstDate);
  return Array.from({ length: days }, (_, index) => {
    const date = toKstDate(new Date(now.getTime() - (days - 1 - index) * DAY_MS));
    return { date, count: counts[date] ?? 0 };
  });
}

// 엑셀에서 바로 열리는 CSV. 쉼표·따옴표·줄바꿈이 든 칸은 따옴표로 감싼다.
// 맨 앞에 BOM을 붙여야 엑셀이 한글을 깨지지 않게 읽는다.
export function toCsv(header: string[], rows: (string | number | boolean | null)[][]): string {
  const cell = (value: string | number | boolean | null) => {
    const text = value === null ? "" : String(value);
    // 엑셀이 수식으로 읽지 않게 =, +, -, @로 시작하는 글은 앞에 '를 붙인다.
    const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
    return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  return `﻿${[header, ...rows].map((row) => row.map(cell).join(",")).join("\r\n")}\r\n`;
}
