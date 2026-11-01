import { describe, expect, it } from "vitest";
import { getRefutedPercent } from "./stats";

describe("getRefutedPercent", () => {
  it("판정 난 것이 없으면 null", () => {
    expect(getRefutedPercent([])).toBeNull();
    expect(getRefutedPercent(["CHECKING", "RELATED_ONLY"])).toBeNull();
  });

  it("판정 안 난 것은 계산에서 뺀다", () => {
    expect(getRefutedPercent(["CHECKING", "REFUTED_MULTI", "SUPPORTED_SINGLE"])).toBe(50);
  });

  it("공식 반박도 반박으로 센다", () => {
    expect(getRefutedPercent(["OFFICIAL_REFUTED"])).toBe(100);
  });

  it("엇갈림은 판정 났지만 반박은 아니다", () => {
    expect(getRefutedPercent(["MIXED", "REFUTED_SINGLE", "REFUTED_MULTI"])).toBe(67);
  });
});
