import { describe, expect, it } from "vitest";
import { GAME_CARDS } from "./cards";
import { dailyIndex, pickRound, proximity } from "./score";

const card = {
  truth: "거짓" as const,
  segments: [{ text: "평범한 말 " }, { text: "단서", clue: true }, { text: "속기 쉬운 곳", trap: true }],
};

describe("proximity", () => {
  it("진실/거짓과 단서를 둘 다 맞히면 도달", () => {
    expect(proximity(card, "거짓", 1)).toBe(2);
  });

  it("하나만 맞히면 가까워짐", () => {
    expect(proximity(card, "거짓", 0)).toBe(1);
    expect(proximity(card, "거짓", null)).toBe(1);
    expect(proximity(card, "진실", 1)).toBe(1);
  });

  it("속기 쉬운 곳은 단서가 아니다", () => {
    expect(proximity(card, "진실", 2)).toBe(0);
    expect(proximity(card, "거짓", 2)).toBe(1);
  });

  it("없는 칸을 누르면 단서가 아니다", () => {
    expect(proximity(card, "진실", 9)).toBe(0);
  });
});

describe("pickRound", () => {
  it("겹치지 않게 count개를 고른다", () => {
    const picked = pickRound([1, 2, 3, 4, 5], 3, () => 0.5);
    expect(picked).toHaveLength(3);
    expect(new Set(picked).size).toBe(3);
  });

  it("원래 배열은 바꾸지 않는다", () => {
    const items = [1, 2, 3];
    pickRound(items, 3, () => 0);
    expect(items).toEqual([1, 2, 3]);
  });
});

describe("문제 목록", () => {
  it("10문제이고 아이디가 겹치지 않는다", () => {
    expect(GAME_CARDS).toHaveLength(10);
    expect(new Set(GAME_CARDS.map((c) => c.id)).size).toBe(10);
  });

  it("모든 문제에 단서가 하나 이상 있고, 단서와 속기 쉬운 곳이 겹치지 않는다", () => {
    for (const c of GAME_CARDS) {
      expect(c.segments.some((s) => s.clue)).toBe(true);
      expect(c.segments.some((s) => s.clue && s.trap)).toBe(false);
    }
  });

  it("거짓 문제는 특징이 있고, 진실 문제는 없다", () => {
    for (const c of GAME_CARDS) {
      expect(c.signals.length > 0).toBe(c.truth === "거짓");
    }
  });

  it("진실과 거짓이 섞여 있다", () => {
    const truths = GAME_CARDS.filter((c) => c.truth === "진실").length;
    expect(truths).toBeGreaterThanOrEqual(3);
    expect(GAME_CARDS.length - truths).toBeGreaterThanOrEqual(3);
  });
});

describe("dailyIndex", () => {
  it("한국 날짜가 같으면 같은 문제", () => {
    const morning = new Date("2026-12-03T00:30:00+09:00");
    const night = new Date("2026-12-03T23:59:00+09:00");
    expect(dailyIndex(morning, 10)).toBe(dailyIndex(night, 10));
  });

  it("다음 날은 다음 문제, 끝나면 처음으로", () => {
    const today = dailyIndex(new Date("2026-12-03T12:00:00+09:00"), 10);
    expect(dailyIndex(new Date("2026-12-04T12:00:00+09:00"), 10)).toBe((today + 1) % 10);
  });

  it("문제가 없으면 0", () => {
    expect(dailyIndex(new Date(), 0)).toBe(0);
  });
});
