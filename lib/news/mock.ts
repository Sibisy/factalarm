import type { NewsArticle, NewsProvider, SearchContext } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;

type MockArticle = Omit<NewsArticle, "publishedAt"> & { day: number };

// 언론사와 기사는 시연용 가상 데이터이며, 제목과 요약은 직접 썼다 (SPEC.md 8장).
// 김정은 사망설 시나리오: 0일 관련 보도 → 3일 반박 1곳 → 8일 여러 언론이 반박.
const DEATH_RUMOR_ARTICLES: MockArticle[] = [
  {
    day: 0,
    url: "https://news.example.com/gasang/health-rumor",
    title: "김정은 건강 이상설 확산, 확인된 내용은 없어",
    description: "온라인에서 건강 이상설이 퍼지고 있지만 사실 여부는 확인되지 않았다는 내용.",
    press: "가상일보",
    domain: "gasang.example.com",
  },
  {
    day: 3,
    url: "https://news.example.com/yesi/no-signs",
    title: "정부 소식통 \"북한 내부에 특이 동향 없는 듯\"",
    description: "공식 발표는 아니지만, 익명의 소식통이 사망설과 달리 특이한 움직임은 없어 보인다고 전했다는 내용.",
    press: "예시뉴스",
    domain: "yesi.example.com",
  },
  {
    day: 8,
    url: "https://news.example.com/moui/public-activity",
    title: "김정은 공개 활동 재개, 사망설 일축",
    description: "공개 행사에 모습을 드러내면서 사망설과 다른 상황이 확인됐다는 내용.",
    press: "모의신문",
    domain: "moui.example.com",
  },
  {
    day: 8,
    url: "https://news.example.com/sample/public-activity",
    title: "[속보] 김정은 공개 활동 재개, 사망설 일축",
    description: "공개 행사 참석 소식을 다른 매체의 보도를 인용해 전하는 내용.",
    press: "샘플경제",
    domain: "sample.example.com",
  },
  {
    day: 8,
    url: "https://news.example.com/hugu/photo-check",
    title: "현장 사진 분석해 보니 최근 행사 맞아",
    description: "공개된 행사 사진이 최근 촬영본으로 확인돼 사망설과 맞지 않는다는 내용.",
    press: "허구타임스",
    domain: "hugu.example.com",
  },
];

const SCENARIOS = [{ keyword: "김정은", articles: DEATH_RUMOR_ARTICLES }];

// 시나리오에 없는 주장은 끝까지 기사가 나오지 않는 소문으로 다룬다.
export class MockNewsProvider implements NewsProvider {
  async search(query: string, { claimCreatedAt, now }: SearchContext): Promise<NewsArticle[]> {
    const elapsedDays = (now.getTime() - claimCreatedAt.getTime()) / DAY_MS;

    return SCENARIOS.filter(({ keyword }) => query.includes(keyword))
      .flatMap(({ articles }) => articles)
      .filter(({ day }) => day <= elapsedDays)
      .map(({ day, ...article }) => ({
        ...article,
        publishedAt: new Date(claimCreatedAt.getTime() + day * DAY_MS).toISOString(),
      }));
  }
}
