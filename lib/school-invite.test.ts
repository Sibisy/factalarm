import { describe, expect, it } from "vitest";
import {
  inviteText,
  inviteUrl,
  normalizeSchoolCode,
  SCHOOL_CODE_PATTERN,
  suggestSchoolCode,
} from "./school-invite";

describe("학교 코드", () => {
  it("대문자로 바꾸고 영어·숫자만 6자리까지 남긴다", () => {
    expect(normalizeSchoolCode(" ds-7k2 ")).toBe("DS7K2");
    expect(normalizeSchoolCode("daesin2026")).toBe("DAESIN");
    expect(normalizeSchoolCode("대신고ab")).toBe("AB");
  });

  it("6자리 영어 대문자·숫자만 받는다", () => {
    expect(SCHOOL_CODE_PATTERN.test("DAESIN")).toBe(true);
    expect(SCHOOL_CODE_PATTERN.test("DS7K20")).toBe(true);
    expect(SCHOOL_CODE_PATTERN.test("DS7K2")).toBe(false);
    expect(SCHOOL_CODE_PATTERN.test("DS7K2!")).toBe(false);
  });

  it("자동 코드는 6자리이고 헷갈리는 글자가 없다", () => {
    const code = suggestSchoolCode();
    expect(SCHOOL_CODE_PATTERN.test(code)).toBe(true);
    expect(/[01IO]/.test(code)).toBe(false);
    expect(suggestSchoolCode(() => 0)).toBe("AAAAAA");
    expect(suggestSchoolCode(() => 0.9999)).toBe("999999");
  });
});

describe("초대 메시지", () => {
  it("학교 이름과 코드, 링크를 넣는다", () => {
    expect(inviteText({ name: "대신고", code: "DAESIN" })).toContain("대신고 친구들");
    expect(inviteText({ name: "대신고", code: "DAESIN" })).toContain("DAESIN");
    expect(inviteUrl("https://factalarm.vercel.app", "DAESIN")).toBe("https://factalarm.vercel.app/app/join/DAESIN");
  });

  it("이름이 없는 예전 코드도 문장이 어색하지 않다", () => {
    expect(inviteText({ name: "", code: "ABCDEF" }).startsWith("친구들,")).toBe(true);
  });
});
