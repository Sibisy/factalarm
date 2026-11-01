import { MockNewsProvider } from "./mock";
import { NaverNewsProvider } from "./naver";
import type { NewsProvider } from "./types";

export function getNewsProvider(): NewsProvider {
  const provider = process.env.NEWS_PROVIDER || (process.env.DEMO_MODE === "true" ? "mock" : "naver");
  if (provider === "mock") return new MockNewsProvider();
  if (provider === "naver") return new NaverNewsProvider();
  throw new Error("NEWS_PROVIDER는 naver 또는 mock이어야 합니다.");
}
