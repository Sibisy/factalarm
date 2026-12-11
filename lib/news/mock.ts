import type { NewsArticle, NewsProvider, SearchContext } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;

type MockArticle = Omit<NewsArticle, "publishedAt"> & { day: number };

// 시연용 가상 데이터 (네이버 검색 키가 없을 때와 발표용).
// 기관이 실제 데이터를 원하지 않아서 (2026-12-03) 사람, 언론사, 기사, 링크를 모두 지어낸 것으로 쓴다.
// 실제 언론사 이름이나 실제 기사 문장은 쓰지 않는다. 링크는 example.com이라 실제 페이지가 없다.
// day는 "등록하고 며칠째에 이 기사가 보이게 할지"다. 기사 날짜도 등록일 + day로 만든다.

// 가상 가수 다온별 사망설: 0일 관련 보도 → 3일 반박 1곳 → 8일 여러 언론이 반박 (받아쓰기 포함)
const SINGER_RUMOR: MockArticle[] = [
  {
    day: 0,
    url: "https://gasang.example.com/news/daonbyeol-rumor",
    title: "가수 다온별 사망설 온라인 확산, 확인된 내용은 없어",
    description: "SNS에서 다온별 사망설이 퍼지고 있지만 사실인지는 아직 확인되지 않았다는 가상 기사.",
    press: "가상일보",
    domain: "gasang.example.com",
  },
  {
    day: 3,
    url: "https://yesi.example.com/news/daonbyeol-agency",
    title: "다온별 측 관계자 \"사망설은 사실과 달라, 건강하게 지내\"",
    description: "소속사 관계자를 취재해 사망설이 사실과 다르다고 전한 가상 기사.",
    press: "예시뉴스",
    domain: "yesi.example.com",
  },
  {
    day: 8,
    url: "https://moui.example.com/news/daonbyeol-stage",
    title: "다온별, 음악 방송 무대 올라 사망설 일축",
    description: "다온별이 음악 방송에 직접 나와 무대를 하면서 사망설과 다른 상황이 확인됐다는 가상 기사.",
    press: "모의신문",
    domain: "moui.example.com",
  },
  {
    day: 8,
    url: "https://sample.example.com/news/daonbyeol-stage",
    title: "[속보] 다온별 음악 방송 무대, 사망설 일축",
    description: "다른 매체의 보도를 인용해 다온별의 무대 소식을 전한 가상 기사.",
    press: "샘플경제",
    domain: "sample.example.com",
  },
  {
    day: 8,
    url: "https://hugu.example.com/news/daonbyeol-photo",
    title: "현장 사진 확인해 보니 이번 주 무대 맞아",
    description: "공개된 무대 사진이 이번 주에 찍힌 것으로 확인돼 사망설과 맞지 않는다는 가상 기사.",
    press: "허구타임스",
    domain: "hugu.example.com",
  },
];

// 백신 맞으면 자석이 붙는다: 0일 언론 검증 → 3일 가상 정부 브리핑이 공식 반박
const VACCINE_MAGNET: MockArticle[] = [
  {
    day: 0,
    url: "https://gasang.example.com/news/vaccine-magnet",
    title: "백신 맞으면 자석이 붙는다? 전문가 \"자석에 붙는 성분 없어\"",
    description: "백신에는 자석에 붙는 성분이 없어 접종 뒤 몸에 자석이 붙을 수 없다는 전문가 설명을 전한 가상 기사.",
    press: "가상일보",
    domain: "gasang.example.com",
  },
  {
    day: 3,
    url: "https://briefing.example.com/factcheck/vaccine-magnet",
    title: "[사실은 이래요] 백신 접종하면 자석이 몸에 붙나요?",
    description: "공개된 백신 성분 정보를 근거로 자석이 붙는다는 주장을 바로잡은 가상 정부 브리핑.",
    press: "가상정책브리핑",
    domain: "briefing.example.com",
  },
];

// 발표 사례 "성심당에서 두바이 쫀득 쿠키 판대" (발표 자료와 같은 지어낸 사례, 2026-12-11)
// 0일 SNS 화제 보도 → 1일 받아쓴 출시 보도 → 2일 그 언론사의 정정보도와 가게 측 입장
// 가게 이름만 발표 자료를 따르고, 언론사·기사·링크·입장은 모두 지어낸 것이다.
const BAKERY_COOKIE: MockArticle[] = [
  {
    day: 0,
    url: "https://gasang.example.com/news/dujjonku-sns",
    title: "\"성심당에 두쫀쿠 나왔다\" SNS 사진 화제, 가게 측 확인은 아직",
    description: "성심당 두바이 쫀득 쿠키 사진이 SNS에서 퍼지고 있지만 가게 측 확인은 아직 없다는 가상 기사.",
    press: "가상일보",
    domain: "gasang.example.com",
  },
  {
    day: 1,
    url: "https://yesi.example.com/news/dujjonku-launch",
    title: "성심당, 두바이 쫀득 쿠키 판매 시작… 벌써 오픈런 조짐",
    description: "SNS에 올라온 사진을 바탕으로 성심당이 두바이 쫀득 쿠키를 팔기 시작했다고 전한 가상 기사.",
    press: "예시뉴스",
    domain: "yesi.example.com",
  },
  {
    day: 2,
    url: "https://yesi.example.com/news/dujjonku-correction",
    title: "[정정보도] 성심당 두바이 쫀득 쿠키 판매 보도를 바로잡습니다",
    description: "성심당이 두바이 쫀득 쿠키를 판다는 앞선 보도가 사실이 아니어서 바로잡는다는 가상 정정보도.",
    press: "예시뉴스",
    domain: "yesi.example.com",
  },
  {
    day: 2,
    url: "https://moui.example.com/news/dujjonku-ai-image",
    title: "성심당 공식 입장문 \"두바이 쫀득 쿠키 판매한 적 없다\"… SNS 사진은 AI로 만든 것",
    description: "성심당이 공식 입장문을 내고 해당 제품을 판 적이 없으며 퍼진 사진은 AI로 만든 이미지라고 직접 밝혔다는 가상 기사.",
    press: "모의신문",
    domain: "moui.example.com",
  },
];

const SCENARIOS = [
  { keywords: ["성심당", "두쫀쿠", "쫀득"], articles: BAKERY_COOKIE },
  { keywords: ["다온별"], articles: SINGER_RUMOR },
  { keywords: ["자석"], articles: VACCINE_MAGNET },
];

// 시나리오에 없는 주장은 끝까지 기사가 나오지 않는 소문으로 다룬다.
export class MockNewsProvider implements NewsProvider {
  async search(query: string, { claimCreatedAt, now }: SearchContext): Promise<NewsArticle[]> {
    const elapsedDays = (now.getTime() - claimCreatedAt.getTime()) / DAY_MS;

    return SCENARIOS.filter(({ keywords }) => keywords.some((keyword) => query.includes(keyword)))
      .flatMap(({ articles }) => articles)
      .filter(({ day }) => day <= elapsedDays)
      .map(({ day, ...article }) => ({
        ...article,
        publishedAt: new Date(claimCreatedAt.getTime() + day * DAY_MS).toISOString(),
      }));
  }
}
