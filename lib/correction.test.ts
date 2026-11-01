import { describe, expect, it } from "vitest";
import { correctionSchema } from "./correction";

describe("correctionSchema", () => {
  const valid = { explanation: "여러 보도에 따르면 다른 상황이 확인됐어요.", signals: ["hearsay"] };

  it("정상 내용은 통과한다", () => {
    expect(correctionSchema.safeParse(valid).success).toBe(true);
  });

  it.each(["이 소문은 거짓이에요.", "가짜 뉴스예요."])("단정 표현은 막는다: %s", (explanation) => {
    expect(correctionSchema.safeParse({ ...valid, explanation }).success).toBe(false);
  });

  it("목록에 없는 신호는 막는다", () => {
    expect(correctionSchema.safeParse({ ...valid, signals: ["unknown"] }).success).toBe(false);
  });

  it("신호는 1~3개만 허용한다", () => {
    expect(correctionSchema.safeParse({ ...valid, signals: [] }).success).toBe(false);
  });
});
