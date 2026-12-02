import { describe, expect, it } from "vitest";
import { maskPersonalInfo } from "./privacy-mask";

describe("개인정보 자동 가리기", () => {
  it("전화번호를 가린다", () => {
    expect(maskPersonalInfo("연락처 010-1234-5678 로 연락").text).toBe("연락처 [전화번호] 로 연락");
    expect(maskPersonalInfo("01012345678번으로").text).toBe("[전화번호]번으로");
    expect(maskPersonalInfo("학교 02-123-4567").text).toBe("학교 [전화번호]");
  });

  it("이메일과 @아이디를 가린다", () => {
    expect(maskPersonalInfo("메일 abc.d@gmail.com 보내").text).toBe("메일 [이메일] 보내");
    expect(maskPersonalInfo("인스타 @insta_id 가 올림").text).toBe("인스타 [아이디] 가 올림");
  });

  it("학번과 반·번호를 가린다", () => {
    expect(maskPersonalInfo("3학년 2반 15번이 그랬대").text).toBe("[학번]이 그랬대");
    expect(maskPersonalInfo("2반 7번 애가").text).toBe("[학번] 애가");
    expect(maskPersonalInfo("학번 20231234 인 학생").text).toBe("학번 [학번] 인 학생");
  });

  it("넘겨받은 이름을 긴 것부터 가린다", () => {
    const r = maskPersonalInfo("김철수가 그랬는데 철수 말로는", ["철수", "김철수"]);
    expect(r.text).toBe("[이름]가 그랬는데 [이름] 말로는");
    expect(r.findings.map((f) => f.original)).toEqual(["김철수", "철수"]);
  });

  it("개인정보가 없으면 그대로 둔다", () => {
    const r = maskPersonalInfo("김정은이 사망했다는 소문", []);
    expect(r).toEqual({ text: "김정은이 사망했다는 소문", findings: [] });
    expect(maskPersonalInfo("2026년 12월 3일에 발표").text).toBe("2026년 12월 3일에 발표");
  });
});
