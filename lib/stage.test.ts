import { describe, expect, it } from "vitest";
import {
  classifyEvidence,
  computeStage,
  hasOpposingReports,
  holdSubmittedJudgment,
  needsCorrectionCard,
  type Judgment,
} from "./stage";

const TITLES: Record<string, string> = {
  a: "서울에서 열린 첫 행사",
  b: "분석 결과가 공개됐다",
};
const SAME_TITLE = "똑같은 제목의 기사입니다";

function judgment(domain: string, overrides: Partial<Judgment>): Judgment {
  return {
    title: TITLES[domain],
    domain,
    relation: "refutes",
    confidence: 0.9,
    isOfficialStatement: false,
    sourceTier: "PRESS",
    ...overrides,
  };
}

const refutes = (domain: string, overrides: Partial<Judgment> = {}) => judgment(domain, overrides);
const supports = (domain: string, overrides: Partial<Judgment> = {}) =>
  judgment(domain, { relation: "supports", ...overrides });

describe("classifyEvidence", () => {
  it("언급만 있으면 판단 보류", () => {
    expect(classifyEvidence(refutes("a", { relation: "mentions_only" }))).toBe("pending");
  });

  it("confidence 0.7 미만은 판단 보류", () => {
    expect(classifyEvidence(refutes("a", { confidence: 0.69 }))).toBe("pending");
  });

  it("confidence 0.7은 반영한다", () => {
    expect(classifyEvidence(refutes("a", { confidence: 0.7 }))).toBe("refutes");
  });

  it("무관한 기사는 뺀다", () => {
    expect(classifyEvidence(refutes("a", { relation: "unrelated" }))).toBe("ignored");
  });
});

describe("computeStage", () => {
  it.each<[string, Judgment[], string]>([
    ["기사 없음", [], "CHECKING"],
    ["무관한 기사만", [refutes("a", { relation: "unrelated" })], "CHECKING"],
    ["판단 보류만", [refutes("a", { confidence: 0.3 })], "RELATED_ONLY"],
    ["반박 1곳", [refutes("a")], "REFUTED_SINGLE"],
    ["반박 2곳", [refutes("a"), refutes("b")], "REFUTED_MULTI"],
    ["지지 1곳", [supports("a")], "SUPPORTED_SINGLE"],
    ["지지 2곳", [supports("a"), supports("b")], "SUPPORTED_MULTI"],
    ["반박과 지지", [refutes("a"), supports("b")], "MIXED"],
    ["공식 반박", [refutes("a", { isOfficialStatement: true })], "OFFICIAL_REFUTED"],
    ["공식 지지", [supports("a", { sourceTier: "OFFICIAL" })], "OFFICIAL_CONFIRMED"],
    [
      "공식 발표는 엇갈림보다 우선",
      [refutes("a", { isOfficialStatement: true }), supports("b")],
      "OFFICIAL_REFUTED",
    ],
    [
      "공식 발표끼리 다르면 엇갈림",
      [refutes("a", { isOfficialStatement: true }), supports("b", { isOfficialStatement: true })],
      "MIXED",
    ],
    ["같은 언론사 2건은 1곳", [refutes("a"), refutes("a", { title: "다른 내용" })], "REFUTED_SINGLE"],
    [
      "받아쓰기 2건은 1곳",
      [refutes("a", { title: SAME_TITLE }), refutes("b", { title: SAME_TITLE })],
      "REFUTED_SINGLE",
    ],
    [
      "보류된 공식 기사는 반영 안 함",
      [refutes("a", { isOfficialStatement: true, confidence: 0.2 })],
      "RELATED_ONLY",
    ],
  ])("%s", (_, judgments, expected) => {
    expect(computeStage(judgments)).toBe(expected);
  });
});

describe("holdSubmittedJudgment", () => {
  const judged = { is_correction_notice: true, is_official_statement: true };

  it.each(["refutes", "supports", "mentions_only"] as const)("%s도 판단 보류로 둔다", (relation) => {
    expect(holdSubmittedJudgment({ ...judged, relation })).toEqual({
      relation: "mentions_only",
      is_correction_notice: false,
      is_official_statement: false,
    });
  });

  it("무관한 기사는 그대로 무관하다", () => {
    expect(holdSubmittedJudgment({ ...judged, relation: "unrelated" }).relation).toBe("unrelated");
  });
});

describe("needsCorrectionCard", () => {
  it.each(["REFUTED_SINGLE", "REFUTED_MULTI", "OFFICIAL_REFUTED", "MIXED"] as const)(
    "%s는 보여준다",
    (stage) => {
      expect(needsCorrectionCard(stage)).toBe(true);
    },
  );

  it.each(["CHECKING", "RELATED_ONLY", "SUPPORTED_MULTI", "OFFICIAL_CONFIRMED"] as const)(
    "%s는 보여주지 않는다",
    (stage) => {
      expect(needsCorrectionCard(stage)).toBe(false);
    },
  );
});

describe("hasOpposingReports", () => {
  it("공식 반박인데 지지 보도가 있으면 true", () => {
    expect(hasOpposingReports("OFFICIAL_REFUTED", [supports("a")])).toBe(true);
  });

  it("공식 반박에 반대 보도가 없으면 false", () => {
    expect(hasOpposingReports("OFFICIAL_REFUTED", [refutes("a")])).toBe(false);
  });

  it("공식 단계가 아니면 false", () => {
    expect(hasOpposingReports("MIXED", [refutes("a"), supports("b")])).toBe(false);
  });
});
