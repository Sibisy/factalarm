import { describe, expect, it } from "vitest";
import {
  clusterArticles,
  countIndependentSources,
  normalizeTitle,
  titleSimilarity,
} from "./clusters";

describe("normalizeTitle", () => {
  it("특수문자와 공백을 없앤다", () => {
    expect(normalizeTitle("[속보] 정부, '특이 동향 없다'")).toBe("속보정부특이동향없다");
  });
});

describe("titleSimilarity", () => {
  it("같은 제목은 1", () => {
    expect(titleSimilarity("정부 특이 동향 없다", "정부, 특이 동향 없다!")).toBe(1);
  });

  it("다른 제목은 낮다", () => {
    expect(titleSimilarity("정부 특이 동향 없다", "내일 전국에 비 소식")).toBeLessThan(0.6);
  });

  it("너무 짧으면 0", () => {
    expect(titleSimilarity("가", "가")).toBe(0);
  });
});

describe("clusterArticles", () => {
  const copy1 = { title: "정부 관계자 특이 동향 없다고 밝혀", domain: "a.example" };
  const copy2 = { title: "[단독] 정부 관계자 특이 동향 없다고 밝혀", domain: "b.example" };
  const other = { title: "공개 활동 재개 모습 포착", domain: "c.example" };

  it("받아쓰기 기사는 한 묶음", () => {
    expect(clusterArticles([copy1, copy2, other])).toHaveLength(2);
  });

  it("같은 언론사는 제목이 달라도 1곳", () => {
    expect(countIndependentSources([copy1, { ...other, domain: "a.example" }])).toBe(1);
  });

  it("다른 언론사의 다른 기사는 따로 센다", () => {
    expect(countIndependentSources([copy1, other])).toBe(2);
  });

  it("A와 B, B와 C가 이어지면 전부 한 묶음", () => {
    const sameDomainAsCopy2 = { title: "완전히 다른 내용의 기사 제목", domain: "b.example" };
    expect(countIndependentSources([copy1, copy2, sameDomainAsCopy2])).toBe(1);
  });

  it("빈 목록은 0곳", () => {
    expect(countIndependentSources([])).toBe(0);
  });
});
