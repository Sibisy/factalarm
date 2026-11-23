import { describe, expect, it } from "vitest";
import { toPlainText } from "./plain-text";

describe("toPlainText", () => {
  it("굵게, 기울임 기호를 뺀다", () => {
    expect(toPlainText("**음료만으로** 키가 *크지* 않아요")).toBe("음료만으로 키가 크지 않아요");
  });

  it("제목, 목록, 인용 기호를 뺀다", () => {
    expect(toPlainText("## 요약\n- 첫째\n1. 둘째\n> 셋째")).toBe("요약 첫째 둘째 셋째");
  });

  it("여러 종류의 따옴표를 뺀다", () => {
    expect(toPlainText(`소식통 "특이 동향 없어" ‘사실과 달라’ 「확인 중」 '카더라'`)).toBe(
      "소식통 특이 동향 없어 사실과 달라 확인 중 카더라",
    );
  });

  it("문장 중간의 숫자와 하이픈은 그대로 둔다", () => {
    expect(toPlainText("2020-05-02에 3곳이 보도했어요")).toBe("2020-05-02에 3곳이 보도했어요");
  });

  it("평범한 글은 바꾸지 않는다", () => {
    expect(toPlainText("공개 행사에 나왔다고 전했다.")).toBe("공개 행사에 나왔다고 전했다.");
  });
});
