import { MockNewsProvider } from "./mock";
import type { NewsProvider } from "./types";

// NaverNewsProvider는 8단계에서 연결한다.
export function getNewsProvider(): NewsProvider {
  return new MockNewsProvider();
}
