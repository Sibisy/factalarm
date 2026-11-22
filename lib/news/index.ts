import "server-only";
import { MockNewsProvider } from "./mock";
import { NaverNewsProvider } from "./naver";
import type { NewsProvider } from "./types";

// 시연 모드에서는 실제 API 없이 정해진 시나리오를 쓴다.
export function getNewsProvider(): NewsProvider {
  return process.env.DEMO_MODE === "true" ? new MockNewsProvider() : new NaverNewsProvider();
}
