import { describe, expect, it } from "vitest";
import {
  formatRecoveryCode,
  generateRecoveryCode,
  hashRecoveryCode,
  isValidRecoveryCode,
  normalizeRecoveryCode,
} from "./recovery";

describe("복구 코드", () => {
  it("4자리씩 끊어서 만든다", () => {
    expect(generateRecoveryCode()).toMatch(/^[2-9A-HJ-NP-Z]{4}(-[2-9A-HJ-NP-Z]{4}){2}$/);
  });

  it("같은 바이트는 같은 코드가 된다", () => {
    expect(formatRecoveryCode(new Uint8Array(12))).toBe("2222-2222-2222");
  });

  it("매번 다른 코드를 만든다", () => {
    expect(generateRecoveryCode()).not.toBe(generateRecoveryCode());
  });

  it("소문자, 공백, 하이픈은 같은 코드로 본다", () => {
    expect(normalizeRecoveryCode(" abcd-efgh hjkm ")).toBe("ABCDEFGHHJKM");
  });

  it("만든 코드는 유효하다", () => {
    expect(isValidRecoveryCode(generateRecoveryCode())).toBe(true);
  });

  it.each(["", "ABCD", "ABCD-EFGH-HJK0", "ABCD-EFGH-HJKM-NPQR"])("잘못된 코드: %s", (code) => {
    expect(isValidRecoveryCode(code)).toBe(false);
  });

  it("입력 모양이 달라도 해시는 같다", async () => {
    expect(await hashRecoveryCode("abcd-efgh-hjkm")).toBe(await hashRecoveryCode("ABCDEFGHHJKM"));
  });

  it("해시에 원문이 남지 않는다", async () => {
    const hash = await hashRecoveryCode("ABCD-EFGH-HJKM");
    expect(hash).toHaveLength(64);
    expect(hash).not.toContain("ABCD");
  });
});
