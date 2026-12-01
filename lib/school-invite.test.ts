import { describe, expect, it } from "vitest";
import { inviteText, inviteUrl, normalizeSchoolCode, SCHOOL_CODE_PATTERN } from "./school-invite";

describe("학교 코드", () => {
  it("공백을 빼고 대문자로 바꾼다", () => {
    expect(normalizeSchoolCode(" ds7 k2 ")).toBe("DS7K2");
  });

  it("헷갈리는 글자가 든 코드는 받지 않는다", () => {
    expect(SCHOOL_CODE_PATTERN.test("DS7K2")).toBe(true);
    expect(SCHOOL_CODE_PATTERN.test("DS0K2")).toBe(false);
    expect(SCHOOL_CODE_PATTERN.test("DS7K")).toBe(false);
  });
});

describe("초대 메시지", () => {
  it("학교 이름과 코드, 링크를 넣는다", () => {
    expect(inviteText({ name: "대신고", code: "DS7K2" })).toContain("대신고 친구들");
    expect(inviteText({ name: "대신고", code: "DS7K2" })).toContain("DS7K2");
    expect(inviteUrl("https://factalarm.vercel.app", "DS7K2")).toBe("https://factalarm.vercel.app/join/DS7K2");
  });

  it("이름이 없는 예전 코드도 문장이 어색하지 않다", () => {
    expect(inviteText({ name: "", code: "ABCDE" }).startsWith("친구들,")).toBe(true);
  });
});
