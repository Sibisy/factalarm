import type { Stage } from "./stage-labels";

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_NOTICE_DAY = 7;
const UNVERIFIED_STAGES: Stage[] = ["CHECKING", "RELATED_ONLY"];

export function getAgeInDays(createdAt: Date, at: Date): number {
  return Math.floor((at.getTime() - createdAt.getTime()) / DAY_MS);
}

export function getCheckIntervalDays(ageInDays: number): number {
  if (ageInDays <= 7) return 1;
  if (ageInDays <= 30) return 2;
  return 7;
}

// 판정이 나도 정정의 정정에 대비해 추적을 멈추지 않는다.
export function getNextCheckAt(createdAt: Date, at: Date): Date {
  const interval = getCheckIntervalDays(getAgeInDays(createdAt, at));
  return new Date(at.getTime() + interval * DAY_MS);
}

export type DueCheck = { id: string; kind: "first" | "recheck" };

// 확인할 때가 된 주장마다 할 일을 정한다.
// 첫 확인이 실패해 한 번도 확인되지 않은 주장(last_checked_at 없음)은 첫 확인부터 다시 한다.
export function planDueChecks(rows: { id: string; last_checked_at: string | null }[]): DueCheck[] {
  return rows.map(({ id, last_checked_at }) => ({
    id,
    kind: last_checked_at === null ? "first" : "recheck",
  }));
}

export function shouldSendWeekNotice(stage: Stage, ageInDays: number, alreadySent: boolean) {
  return !alreadySent && ageInDays >= WEEK_NOTICE_DAY && UNVERIFIED_STAGES.includes(stage);
}
