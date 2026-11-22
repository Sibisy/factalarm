import { describe, expect, it } from "vitest";
import {
  getAgeInDays,
  getCheckIntervalDays,
  getNextCheckAt,
  planDueChecks,
  shouldSendWeekNotice,
} from "./schedule";

describe("planDueChecks", () => {
  it("한 번도 확인되지 않은 주장은 첫 확인, 나머지는 다시 확인으로 나눈다", () => {
    expect(
      planDueChecks([
        { id: "a", last_checked_at: null },
        { id: "b", last_checked_at: "2026-01-02T00:00:00Z" },
      ]),
    ).toEqual([
      { id: "a", kind: "first" },
      { id: "b", kind: "recheck" },
    ]);
  });

  it("순서를 바꾸지 않는다", () => {
    const rows = ["c", "a", "b"].map((id) => ({ id, last_checked_at: null }));
    expect(planDueChecks(rows).map((check) => check.id)).toEqual(["c", "a", "b"]);
  });

  it("빈 목록이면 할 일이 없다", () => {
    expect(planDueChecks([])).toEqual([]);
  });
});

const DAY_MS = 24 * 60 * 60 * 1000;
const createdAt = new Date("2026-01-01T00:00:00Z");
const daysLater = (days: number) => new Date(createdAt.getTime() + days * DAY_MS);

describe("getAgeInDays", () => {
  it("다 채우지 못한 날은 세지 않는다", () => {
    expect(getAgeInDays(createdAt, new Date(daysLater(3).getTime() - 1))).toBe(2);
    expect(getAgeInDays(createdAt, daysLater(3))).toBe(3);
  });
});

describe("getCheckIntervalDays", () => {
  it.each([
    [0, 1],
    [1, 1],
    [7, 1],
    [8, 2],
    [30, 2],
    [31, 7],
    [400, 7],
  ])("%i일째는 %i일마다", (age, interval) => {
    expect(getCheckIntervalDays(age)).toBe(interval);
  });
});

describe("getNextCheckAt", () => {
  it.each([
    [0, 1],
    [7, 8],
    [8, 10],
    [31, 38],
  ])("%i일째 확인하면 %i일째에 다시 확인", (age, next) => {
    expect(getNextCheckAt(createdAt, daysLater(age))).toEqual(daysLater(next));
  });
});

describe("shouldSendWeekNotice", () => {
  it("7일째에 아직 확인 중이면 보낸다", () => {
    expect(shouldSendWeekNotice("CHECKING", 7, false)).toBe(true);
    expect(shouldSendWeekNotice("RELATED_ONLY", 7, false)).toBe(true);
  });

  it("7일이 지나 처음 확인해도 보낸다", () => {
    expect(shouldSendWeekNotice("CHECKING", 9, false)).toBe(true);
  });

  it("7일 전에는 안 보낸다", () => {
    expect(shouldSendWeekNotice("CHECKING", 6, false)).toBe(false);
  });

  it("이미 보냈으면 안 보낸다", () => {
    expect(shouldSendWeekNotice("CHECKING", 8, true)).toBe(false);
  });

  it("판정이 났으면 안 보낸다", () => {
    expect(shouldSendWeekNotice("REFUTED_SINGLE", 7, false)).toBe(false);
  });
});
