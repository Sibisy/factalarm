import { describe, expect, it } from "vitest";
import { assignRanks } from "./ranking-rules";

describe("랭킹 순위", () => {
  it("많이 올린 순서로, 같은 수는 같은 등수", () => {
    const ranked = assignRanks([
      { id: "a", count: 3 },
      { id: "b", count: 7 },
      { id: "c", count: 3 },
      { id: "d", count: 1 },
      { id: "e", count: 0 },
    ]);
    expect(ranked.map((r) => `${r.id}${r.rank}`)).toEqual(["b1", "a2", "c2", "d4"]);
  });
});
