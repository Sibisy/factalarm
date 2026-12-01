import { describe, expect, it } from "vitest";
import { countBy, dailyCounts, toCsv, toKstDate, topEntries } from "./admin-stats";

describe("countBy / topEntries", () => {
  it("개수를 세고 많은 순으로 자른다", () => {
    const counts = countBy(["a", "b", "a", "c", "a", "b"], (x) => x);
    expect(counts).toEqual({ a: 3, b: 2, c: 1 });
    expect(topEntries(counts, 2)).toEqual([["a", 3], ["b", 2]]);
  });
});

describe("toKstDate", () => {
  it("한국 시간 날짜로 바꾼다", () => {
    expect(toKstDate("2026-11-30T16:00:00Z")).toBe("2026-12-01");
    expect(toKstDate("2026-11-30T14:59:00Z")).toBe("2026-11-30");
  });
});

describe("dailyCounts", () => {
  it("최근 며칠을 빈 날까지 채워서 센다", () => {
    const now = new Date("2026-12-01T03:00:00Z"); // 한국 12월 1일 낮
    const result = dailyCounts(
      ["2026-11-30T01:00:00Z", "2026-11-30T02:00:00Z", "2026-11-28T00:00:00Z", "2026-12-01T01:00:00Z"],
      3,
      now,
    );
    expect(result).toEqual([
      { date: "2026-11-29", count: 0 },
      { date: "2026-11-30", count: 2 },
      { date: "2026-12-01", count: 1 },
    ]);
  });
});

describe("toCsv", () => {
  it("엑셀용 BOM, 따옴표 처리, 수식 막기", () => {
    const csv = toCsv(["소문", "수"], [["쉼표, 있음", 1], ['따옴표 "a"', 2], ["=1+1", null]]);
    expect(csv.startsWith("﻿소문,수\r\n")).toBe(true);
    expect(csv).toContain('"쉼표, 있음",1');
    expect(csv).toContain('"따옴표 ""a""",2');
    expect(csv).toContain("'=1+1,");
  });
});
