import { describe, expect, it } from "vitest";
import { MockNewsProvider } from "./mock";

const DAY_MS = 24 * 60 * 60 * 1000;
const createdAt = new Date("2026-12-01T00:00:00+09:00");
const at = (days: number) => ({ claimCreatedAt: createdAt, now: new Date(createdAt.getTime() + days * DAY_MS) });

describe("MockNewsProvider", () => {
  const provider = new MockNewsProvider();

  it("실제 보도 순서대로 날짜가 지나야 기사가 보인다", async () => {
    const first = await provider.search("김정은 사망", at(0));
    const later = await provider.search("김정은 사망", at(11));
    expect(first.length).toBeLessThan(later.length);
    expect(later.every(({ url }) => url.startsWith("https://"))).toBe(true);
  });

  it("기사 날짜는 실제 보도 날짜를 그대로 쓴다", async () => {
    const [article] = await provider.search("백신 자석", at(0));
    expect(article.publishedAt.startsWith("2021-06-06")).toBe(true);
  });

  it("시나리오에 없는 소문은 기사가 없다", async () => {
    expect(await provider.search("탕후루 당뇨", at(30))).toEqual([]);
  });
});
