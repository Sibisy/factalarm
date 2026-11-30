import "server-only";
import { naverResponseSchema, toNewsArticle } from "./naver-parse";
import type { NewsArticle, NewsProvider } from "./types";

const NAVER_NEWS_URL = "https://naverapihub.apigw.ntruss.com/search/v1/news";
const RESULTS_PER_QUERY = "10";

// date: 최신순(추적용), sim: 정확도순(이미 나온 기사를 찾는 바로 확인용)
export class NaverNewsProvider implements NewsProvider {
  constructor(private readonly sort: "date" | "sim" = "date") {}

  async search(query: string): Promise<NewsArticle[]> {
    const params = new URLSearchParams({ query, display: RESULTS_PER_QUERY, sort: this.sort });
    const response = await fetch(`${NAVER_NEWS_URL}?${params}`, {
      headers: {
        "X-NCP-APIGW-API-KEY-ID": process.env.NAVER_CLIENT_ID ?? "",
        "X-NCP-APIGW-API-KEY": process.env.NAVER_CLIENT_SECRET ?? "",
      },
    });
    if (!response.ok) throw new Error(`네이버 뉴스 검색 오류: ${response.status}`);

    const { items } = naverResponseSchema.parse(await response.json());
    return items.map(toNewsArticle).filter((article) => article !== null);
  }
}
