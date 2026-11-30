import { describe, expect, it } from "vitest";
import { getCardClaimText, getCardSummary, takeSentences, truncate } from "./share-card";

describe("truncate", () => {
  it("짧으면 그대로, 길면 말줄임표를 붙인다", () => {
    expect(truncate("짧은 글", 10)).toBe("짧은 글");
    expect(truncate("가나다라마바사", 5)).toBe("가나다라…");
  });
});

describe("takeSentences", () => {
  it("한도 안에 들어가는 문장까지만 쓴다", () => {
    expect(takeSentences("첫 문장이에요. 두 번째 문장이에요. 세 번째예요.", 20)).toBe(
      "첫 문장이에요. 두 번째 문장이에요.",
    );
  });

  it("첫 문장이 너무 길면 글자 수로 자른다", () => {
    expect(takeSentences("아주아주아주아주 긴 문장", 6)).toBe("아주아주아…");
  });

  it("마크다운 기호를 지운다", () => {
    expect(takeSentences("**보도에 따르면** 사실과 달라요.", 50)).toBe("보도에 따르면 사실과 달라요.");
  });
});

describe("getCardSummary", () => {
  it("실제로는 설명이 있으면 그걸 쓴다", () => {
    const summary = getCardSummary({
      correction: { explanation: "보도에 따르면 공개 활동을 했어요.", signals: ["hearsay"] },
      breakdown: null,
    });
    expect(summary).toEqual({
      kind: "text",
      heading: "기사로 보면 실제로는",
      text: "보도에 따르면 공개 활동을 했어요.",
    });
  });

  it("설명이 없으면 바로 확인한 주장을 3개까지 쓴다", () => {
    const part = { sources: [], supportCount: 0, refuteCount: 2, status: "refuted" as const };
    const summary = getCardSummary({
      correction: null,
      breakdown: {
        parts: ["가", "나", "다", "라"].map((text) => ({ ...part, text })),
        signals: [],
        articleCount: 2,
      },
    });
    expect(summary.kind).toBe("parts");
    if (summary.kind === "parts") {
      expect(summary.parts).toHaveLength(3);
      expect(summary.parts[0]).toEqual({ text: "가", label: "반대 기사 2곳" });
    }
  });

  it("아무것도 없으면 기다리는 중이라고 쓴다", () => {
    expect(getCardSummary({ correction: null, breakdown: null }).kind).toBe("empty");
  });
});

describe("getCardClaimText", () => {
  it("소문이 길면 자른다", () => {
    expect(getCardClaimText("가".repeat(100))).toHaveLength(70);
  });
});
