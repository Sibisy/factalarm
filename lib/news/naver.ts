import { z } from "zod";
import type { NewsArticle, NewsProvider } from "./types";

const responseSchema = z.object({
  items: z.array(z.object({
    title: z.string(),
    description: z.string(),
    originallink: z.string(),
    link: z.string(),
    pubDate: z.string(),
  })),
});

const entities: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", "#39": "'", nbsp: " ",
};

function cleanText(value: string): string {
  return value.replace(/<[^>]*>/g, "").replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
    const lower = entity.toLowerCase();
    if (entities[lower]) return entities[lower];
    const code = lower.startsWith("#x") ? parseInt(lower.slice(2), 16) : lower.startsWith("#") ? parseInt(lower.slice(1), 10) : NaN;
    return Number.isInteger(code) && code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff)
      ? String.fromCodePoint(code) : match;
  }).trim();
}

export class NaverNewsProvider implements NewsProvider {
  async search(query: string): Promise<NewsArticle[]> {
    const id = process.env.NAVER_CLIENT_ID;
    const secret = process.env.NAVER_CLIENT_SECRET;
    if (!id || !secret) throw new Error("네이버 뉴스 검색 API 키가 설정되지 않았어요.");

    const url = new URL("https://openapi.naver.com/v1/search/news.json");
    url.search = new URLSearchParams({ query, display: "20", sort: "date" }).toString();
    const response = await fetch(url, {
      headers: { "X-Naver-Client-Id": id, "X-Naver-Client-Secret": secret },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error(`네이버 뉴스 검색 실패 (HTTP ${response.status})`);

    const { items } = responseSchema.parse(await response.json());
    return items.flatMap((item) => {
      let articleUrl: URL;
      try {
        articleUrl = new URL(item.originallink || item.link);
        if (!["http:", "https:"].includes(articleUrl.protocol)) return [];
      } catch { return []; }
      const date = new Date(item.pubDate);
      const title = cleanText(item.title);
      if (!title || Number.isNaN(date.getTime())) return [];
      const domain = articleUrl.hostname.toLowerCase().replace(/^www\./, "");
      return [{
        url: articleUrl.href,
        title,
        description: cleanText(item.description).slice(0, 200),
        press: domain,
        domain,
        publishedAt: date.toISOString(),
      }];
    });
  }
}
