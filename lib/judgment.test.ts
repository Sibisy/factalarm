import { describe, expect, it } from "vitest";
import { canJudge, compareJudgment, countSameDirection, grownSignals, judgmentInputSchema } from "./judgment";

describe("canJudge", () => {
  it("결과가 나오기 전에만 남길 수 있다", () => {
    expect(canJudge("CHECKING")).toBe(true);
    expect(canJudge("RELATED_ONLY")).toBe(true);
    expect(canJudge("REFUTED_SINGLE")).toBe(false);
    expect(canJudge("MIXED")).toBe(false);
    expect(canJudge("OFFICIAL_CONFIRMED")).toBe(false);
  });
});

describe("compareJudgment", () => {
  const fake = { verdict: "false" as const, signals: ["no_source" as const, "promotion" as const] };

  it("결과 전이면 pending이고 특징 비교도 안 한다", () => {
    expect(compareJudgment(fake, "RELATED_ONLY", ["no_source"])).toEqual({ outcome: "pending", caught: [], missed: [] });
  });

  it("가짜 같아 + 반박이면 같은 방향", () => {
    expect(compareJudgment(fake, "REFUTED_MULTI", null).outcome).toBe("same");
    expect(compareJudgment(fake, "OFFICIAL_REFUTED", null).outcome).toBe("same");
  });

  it("가짜 같아 + 사실 보도면 다른 방향", () => {
    expect(compareJudgment(fake, "SUPPORTED_MULTI", null).outcome).toBe("different");
  });

  it("사실 같아 + 사실 보도면 같은 방향", () => {
    expect(compareJudgment({ verdict: "true", signals: [] }, "OFFICIAL_CONFIRMED", null).outcome).toBe("same");
  });

  it("모르겠어는 unsure, 엇갈리면 mixed", () => {
    expect(compareJudgment({ verdict: "unsure", signals: [] }, "REFUTED_MULTI", null).outcome).toBe("unsure");
    expect(compareJudgment(fake, "MIXED", null).outcome).toBe("mixed");
  });

  it("바로잡기 카드 특징과 맞춰 잡은 것과 놓친 것을 나눈다", () => {
    const result = compareJudgment(fake, "REFUTED_MULTI", ["no_source", "sensational"]);
    expect(result.caught).toEqual(["no_source"]);
    expect(result.missed).toEqual(["sensational"]);
  });
});

describe("grownSignals", () => {
  it("지난번에 놓친 특징을 이번에 잡았으면 돌려준다", () => {
    expect(grownSignals(["no_source", "hearsay"], ["hearsay", "promotion"])).toEqual(["hearsay"]);
    expect(grownSignals(["no_source"], [])).toEqual([]);
  });
});

describe("countSameDirection", () => {
  it("결과와 같은 방향인 판단만 센다", () => {
    expect(
      countSameDirection([
        { verdict: "false", stage: "REFUTED_SINGLE" },
        { verdict: "true", stage: "REFUTED_MULTI" },
        { verdict: "unsure", stage: "OFFICIAL_REFUTED" },
        { verdict: "false", stage: "CHECKING" },
        { verdict: "true", stage: "SUPPORTED_SINGLE" },
      ]),
    ).toBe(2);
  });
});

describe("judgmentInputSchema", () => {
  it("겹친 특징은 하나로 합친다", () => {
    expect(judgmentInputSchema.parse({ verdict: "false", signals: ["no_source", "no_source"] }).signals).toEqual(["no_source"]);
  });

  it("모르는 값은 막는다", () => {
    expect(judgmentInputSchema.safeParse({ verdict: "maybe", signals: [] }).success).toBe(false);
    expect(judgmentInputSchema.safeParse({ verdict: "true", signals: ["unknown"] }).success).toBe(false);
  });
});
