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
