import { describe, expect, it } from "vitest";
import { buildSpot, diffIndexes, spotProgress } from "./spot";

const press = ["가상일보", "예시뉴스"];

const row = (over: Record<string, unknown>) => ({
  label: "무엇",
  rumor: "사고로 사망했다",
  actual: "건강하게 지냄",
  differs: true,
  why: "관계자가 사실과 다르다고 밝혔어요.",
  sources: [2],
  ...over,
});

describe("buildSpot", () => {
  it("기사 번호를 언론사 이름으로 바꾼다", () => {
    const spot = buildSpot({ rows: [row({ label: "누구", rumor: "다온별", actual: "다온별", differs: false }), row({})] }, press);
    expect(spot?.rows[1].sources).toEqual(["예시뉴스"]);
    expect(spot?.rows[0]).toMatchObject({ differs: false, actual: "다온별", sources: [] });
  });

  it("기사 번호가 없거나 없는 번호면 그 다른 곳은 버린다", () => {
    const spot = buildSpot(
      { rows: [row({ label: "누구", rumor: "다온별", actual: "다온별", differs: false }), row({ sources: [] }), row({ sources: [9] })] },
      press,
    );
    expect(spot).toBeNull();
  });

  it("거짓·가짜라는 말이 들어간 줄은 버린다", () => {
    const spot = buildSpot({ rows: [row({ label: "누구", differs: false }), row({ actual: "가짜 소문" }), row({ label: "언제" })] }, press);
    expect(spot?.rows.map((r) => r.label)).toEqual(["누구", "언제"]);
  });

  it("같은 내용인데 differs라고 하면 같은 곳으로 본다", () => {
    const spot = buildSpot({ rows: [row({ actual: "사고로 사망했다" }), row({ label: "언제" })] }, press);
    expect(spot?.rows[0].differs).toBe(false);
  });

  it("다른 곳이 하나도 없거나 줄이 하나뿐이면 만들지 않는다", () => {
    expect(buildSpot({ rows: [row({ differs: false }), row({ label: "언제", differs: false })] }, press)).toBeNull();
    expect(buildSpot({ rows: [row({})] }, press)).toBeNull();
    expect(buildSpot("이상한 답", press)).toBeNull();
  });

  it("다른 곳은 3개까지만", () => {
    const spot = buildSpot({ rows: ["가", "나", "다", "라"].map((label) => row({ label })) }, press);
    expect(spot && diffIndexes(spot)).toEqual([0, 1, 2]);
  });
});

describe("spotProgress", () => {
  const spot = buildSpot({ rows: [row({ label: "누구", differs: false }), row({}), row({ label: "언제" })] }, press)!;

  it("찾은 순서대로 번호를 붙이고, 같은 곳·중복은 세지 않는다", () => {
    const { numbers, done } = spotProgress(spot, [2, 0, 2]);
    expect([...numbers]).toEqual([[2, 1]]);
    expect(done).toBe(false);
  });

  it("다른 곳을 다 찾으면 done", () => {
    expect(spotProgress(spot, [1, 2]).done).toBe(true);
  });
});
