import { describe, expect, it } from "vitest";
import { getSourceTier } from "../../config/sources";
import { MockNewsProvider } from "./mock";

const DAY_MS = 24 * 60 * 60 * 1000;
const createdAt = new Date("2026-12-01T00:00:00+09:00");
const at = (days: number) => ({ claimCreatedAt: createdAt, now: new Date(createdAt.getTime() + days * DAY_MS) });

describe("MockNewsProvider", () => {
  const provider = new MockNewsProvider();

  it("0일 → 3일 → 8일 순서로 기사가 늘어난다", async () => {
    expect(await provider.search("다온별 사망", at(0))).toHaveLength(1);
    expect(await provider.search("다온별 사망", at(3))).toHaveLength(2);
    expect(await provider.search("다온별 사망", at(8))).toHaveLength(5);
  });

  it("성심당 두쫀쿠: 0일 → 1일 → 2일(정정보도) 순서로 기사가 늘어난다", async () => {
    expect(await provider.search("성심당 두바이 쫀득 쿠키", at(0))).toHaveLength(1);
    expect(await provider.search("성심당 두바이 쫀득 쿠키", at(1))).toHaveLength(2);
    const day2 = await provider.search("두쫀쿠 판매", at(2));
    expect(day2).toHaveLength(4);
    expect(day2.some(({ title }) => title.startsWith("[정정보도]"))).toBe(true);
  });

  it("기사 날짜는 등록일에 day를 더한 날이다", async () => {
    const articles = await provider.search("백신 자석", at(3));
    expect(articles.map((a) => a.publishedAt)).toEqual([
      createdAt.toISOString(),
      new Date(createdAt.getTime() + 3 * DAY_MS).toISOString(),
    ]);
  });

  it("모든 기사는 가상 주소(example.com)다", async () => {
    const all = [
      ...(await provider.search("성심당", at(30))),
      ...(await provider.search("다온별", at(30))),
      ...(await provider.search("자석", at(30))),
    ];
    expect(all.every(({ domain, url }) => domain.endsWith(".example.com") && new URL(url).hostname === domain)).toBe(true);
  });

  it("가상 정부 브리핑은 공식 출처로 센다", async () => {
    const [, briefing] = await provider.search("백신 자석", at(3));
    expect(getSourceTier(briefing.domain, briefing.title, false)).toBe("OFFICIAL");
  });

  it("시나리오에 없는 소문은 기사가 없다", async () => {
    expect(await provider.search("탕후루 당뇨", at(30))).toEqual([]);
  });
});
