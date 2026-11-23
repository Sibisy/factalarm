import { describe, expect, it } from "vitest";
import {
  countEvidenceSources,
  getEvidenceShares,
  getPressAliases,
  getTrackingDay,
} from "./evidence-view";

describe("countEvidenceSources", () => {
  it("받아쓰기 묶음은 1곳으로 센다", () => {
    const clusters = [
      [{ relation: "refutes" as const }, { relation: "refutes" as const }],
      [{ relation: "refutes" as const }],
      [{ relation: "pending" as const }],
    ];
    expect(countEvidenceSources(clusters)).toEqual({ refutes: 2, supports: 0, pending: 1 });
  });

  it("한 묶음에 반박과 지지가 섞이면 양쪽에 1곳씩 센다", () => {
    const clusters = [[{ relation: "refutes" as const }, { relation: "supports" as const }]];
    expect(countEvidenceSources(clusters)).toEqual({ refutes: 1, supports: 1, pending: 0 });
  });

  it("기사가 없으면 모두 0", () => {
    expect(countEvidenceSources([])).toEqual({ refutes: 0, supports: 0, pending: 0 });
  });
});

describe("getEvidenceShares", () => {
  it("곳 수를 비율로 바꾼다", () => {
    expect(getEvidenceShares({ refutes: 3, supports: 1, pending: 0 })).toEqual({
      refutes: 75,
      supports: 25,
      pending: 0,
    });
  });

  it("합이 0이면 나누지 않고 0을 돌려준다", () => {
    expect(getEvidenceShares({ refutes: 0, supports: 0, pending: 0 })).toEqual({
      refutes: 0,
      supports: 0,
      pending: 0,
    });
  });
});

describe("getTrackingDay", () => {
  const createdAt = new Date("2026-01-01T09:00:00Z");

  it("등록한 날은 1일째", () => {
    expect(getTrackingDay(createdAt, new Date("2026-01-01T20:00:00Z"))).toBe(1);
  });

  it("7일 지나면 8일째", () => {
    expect(getTrackingDay(createdAt, new Date("2026-01-08T09:00:00Z"))).toBe(8);
  });

  it("시계가 등록 시각보다 앞서도 1일째", () => {
    expect(getTrackingDay(createdAt, new Date("2025-12-31T00:00:00Z"))).toBe(1);
  });
});

describe("getPressAliases", () => {
  it("처음 나온 순서대로 A, B를 붙이고 같은 언론사는 같은 이름", () => {
    const aliases = getPressAliases(["가상일보", "예시뉴스", "가상일보"]);
    expect(aliases.get("가상일보")).toBe("언론사 A");
    expect(aliases.get("예시뉴스")).toBe("언론사 B");
    expect(aliases.size).toBe(2);
  });

  it("26곳이 넘으면 AA부터 이어진다", () => {
    const presses = Array.from({ length: 27 }, (_, i) => `언론사${i}`);
    expect(getPressAliases(presses).get("언론사26")).toBe("언론사 AA");
  });
});
