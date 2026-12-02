import { describe, expect, it } from "vitest";
import { showsToast, toastEffects, TOAST_DURATION, TIER_ORDER } from "./tiers";

describe("칭호 등급", () => {
  it("등급이 오를수록 알림 효과가 쌓인다", () => {
    expect(toastEffects("bronze")).toEqual({ shine: false, sparkles: false, edgeGlow: false, vibrate: false, dim: false });
    expect(toastEffects("silver").shine).toBe(true);
    expect(toastEffects("gold")).toMatchObject({ shine: true, sparkles: true, edgeGlow: false });
    expect(toastEffects("platinum")).toMatchObject({ sparkles: true, edgeGlow: true, vibrate: false });
    expect(toastEffects("diamond")).toMatchObject({ edgeGlow: true, vibrate: true, dim: false });
    expect(toastEffects("special")).toMatchObject({ vibrate: true, dim: true });
  });

  it("관리자 칭호는 알림을 띄우지 않는다", () => {
    expect(showsToast("admin")).toBe(false);
    expect(showsToast("bronze")).toBe(true);
  });

  it("높은 등급일수록 오래 보여준다", () => {
    const shown = TIER_ORDER.filter(showsToast).map((t) => TOAST_DURATION[t]);
    expect([...shown].sort((a, b) => a - b)).toEqual(shown);
  });
});
