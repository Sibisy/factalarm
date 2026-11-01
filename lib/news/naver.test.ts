import { afterEach, describe, expect, it, vi } from "vitest";
import { NaverNewsProvider } from "./naver";
import { getNewsProvider } from "./index";
import { MockNewsProvider } from "./mock";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("네이버 뉴스 검색", () => {
  it("검색어와 인증 헤더를 보내고 원문 출처와 정리된 제목을 반환한다", async () => {
    vi.stubEnv("NAVER_CLIENT_ID", "client");
    vi.stubEnv("NAVER_CLIENT_SECRET", "secret");
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ items: [{
      title: "<b>검색</b> &amp; 뉴스", description: "기사 &quot;요약&quot;",
      originallink: "https://www.example.com/news/1", link: "https://news.naver.com/1",
      pubDate: "Mon, 01 Jun 2026 12:00:00 +0900",
    }] }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const result = await new NaverNewsProvider().search("한국 뉴스");
    const [url, options] = fetchMock.mock.calls[0];
    expect(new URL(url).searchParams.get("query")).toBe("한국 뉴스");
    expect(options.headers["X-Naver-Client-Id"]).toBe("client");
    expect(options.headers["X-Naver-Client-Secret"]).toBe("secret");
    expect(result).toEqual([{ url: "https://www.example.com/news/1", title: "검색 & 뉴스", description: '기사 "요약"', press: "example.com", domain: "example.com", publishedAt: "2026-06-01T03:00:00.000Z" }]);
  });

  it("키가 없거나 API가 실패하면 빈 결과로 속이지 않는다", async () => {
    vi.stubEnv("NAVER_CLIENT_ID", "");
    vi.stubEnv("NAVER_CLIENT_SECRET", "");
    await expect(new NaverNewsProvider().search("검색")).rejects.toThrow("API 키");
    vi.stubEnv("NAVER_CLIENT_ID", "client");
    vi.stubEnv("NAVER_CLIENT_SECRET", "secret");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", { status: 429 })));
    await expect(new NaverNewsProvider().search("검색")).rejects.toThrow("429");
  });

  it("시연 모드를 유지하고 실제 검색을 명시적으로 선택할 수 있다", () => {
    vi.stubEnv("DEMO_MODE", "true");
    vi.stubEnv("NEWS_PROVIDER", "");
    expect(getNewsProvider()).toBeInstanceOf(MockNewsProvider);
    vi.stubEnv("NEWS_PROVIDER", "naver");
    expect(getNewsProvider()).toBeInstanceOf(NaverNewsProvider);
  });
});
