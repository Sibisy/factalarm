// 칭호 숫자 계산에 쓰는 순수 함수 (한국 시간 기준)

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

// 한국 시간 날짜 (YYYY-MM-DD)
export function kstDate(at: Date | string): string {
  return new Date(new Date(at).getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);
}

// 한국 시간 시각 정보
export function kstParts(at: Date | string) {
  const d = new Date(new Date(at).getTime() + KST_OFFSET_MS);
  return {
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    weekday: d.getUTCDay(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
  };
}

// 하루에 5개까지만 센 소문 수
export function cappedDailyCount(createdAts: (Date | string)[], perDay = 5): number {
  const byDay = new Map<string, number>();
  for (const at of createdAts) {
    const day = kstDate(at);
    byDay.set(day, Math.min(perDay, (byDay.get(day) ?? 0) + 1));
  }
  let total = 0;
  for (const n of byDay.values()) total += n;
  return total;
}

// 가장 길게 이어진 연속 접속 일수 (날짜는 YYYY-MM-DD)
export function longestStreak(days: string[]): number {
  const sorted = [...new Set(days)].sort();
  let best = 0;
  let run = 0;
  let prev: number | null = null;
  for (const day of sorted) {
    const t = Date.parse(`${day}T00:00:00Z`);
    run = prev !== null && t - prev === DAY_MS ? run + 1 : 1;
    best = Math.max(best, run);
    prev = t;
  }
  return best;
}

// 봄(3~5월) 여름(6~8월) 가을(9~11월) 겨울(12~2월) 중 몇 계절에 소문을 올렸는지
export function seasonCount(createdAts: (Date | string)[]): number {
  const seasons = new Set<number>();
  for (const at of createdAts) {
    const { month } = kstParts(at);
    seasons.add(Math.floor((month % 12) / 3));
  }
  return seasons.size;
}

export function isFriday13(day: string): boolean {
  const d = new Date(`${day}T00:00:00Z`);
  return d.getUTCDate() === 13 && d.getUTCDay() === 5;
}

// 밤 12시~새벽 5시 (한국 시간)
export function isOwlHour(at: Date | string): boolean {
  return kstParts(at).hour < 5;
}

// 자정 0시 0분 (앞뒤로 조금 여유를 둔다: 23:59:30 ~ 00:01:00)
export function isMidnight(at: Date | string): boolean {
  const { hour, minute } = kstParts(at);
  const seconds = new Date(new Date(at).getTime() + KST_OFFSET_MS).getUTCSeconds();
  return (hour === 0 && minute === 0) || (hour === 23 && minute === 59 && seconds >= 30);
}

// 이번 주를 가리키는 값 (한국 시간 월요일 날짜)
export function kstWeekKey(at: Date | string): string {
  const d = new Date(new Date(at).getTime() + KST_OFFSET_MS);
  const back = (d.getUTCDay() + 6) % 7;
  return new Date(d.getTime() - back * DAY_MS).toISOString().slice(0, 10);
}

export const JUDGED_STAGES = new Set([
  "REFUTED_SINGLE",
  "REFUTED_MULTI",
  "SUPPORTED_SINGLE",
  "SUPPORTED_MULTI",
  "MIXED",
  "OFFICIAL_REFUTED",
  "OFFICIAL_CONFIRMED",
]);

export const OFFICIAL_STAGES = new Set(["OFFICIAL_REFUTED", "OFFICIAL_CONFIRMED"]);
