import type { NewsArticle, NewsProvider, SearchContext } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;

type DemoArticle = NewsArticle & { day: number };

// 시연용 실제 기사 (네이버 검색 키가 없어서 미리 골라 둔 것).
// 제목·언론사·날짜·링크는 2026-11-30에 원문 페이지에서 하나씩 확인했다.
// description은 원문을 베끼지 않고 직접 쓴 한 줄 설명이다. 본문은 담지 않는다.
// day는 "등록하고 며칠째에 이 기사가 보이게 할지"다. 실제 보도 순서를 그대로 따른다.

// 김정은 사망설 (2020년 4~5월): 0일 CNN 위중설과 정부 반박 → 1일 청와대 → 11일 공개활동 재개
const KIM_JONG_UN: DemoArticle[] = [
  {
    day: 0,
    url: "https://www.newdaily.co.kr/site/data/html/2020/04/21/2020042100132.html",
    title: "CNN “김정은 위중한 상태”… 청와대 “북한 특이동향 없다”",
    description: "CNN의 김정은 위중 보도와 심혈관 시술설, 북한 내 특이동향이 없다는 청와대 입장을 함께 전한 기사.",
    press: "뉴데일리",
    domain: "newdaily.co.kr",
    publishedAt: "2020-04-21T12:54:00+09:00",
  },
  {
    day: 0,
    url: "https://mobile.newsis.com/view/NISX20200421_0001001310",
    title: "김정은 건강이상설에 靑 \"정상 활동 중…측근과 지방 체류\"(종합2보)",
    description: "청와대 고위 관계자가 김정은이 측근과 지방에 머물며 정상적으로 활동하고 있다고 밝혔다는 기사.",
    press: "뉴시스",
    domain: "newsis.com",
    publishedAt: "2020-04-21T15:49:00+09:00",
  },
  {
    day: 0,
    url: "https://m.seoul.co.kr/news/2020/04/21/20200421500203",
    title: "국정원 “김정은 위독? 건강 특이징후 없다”…국회에 보고",
    description: "국가정보원이 김정은 건강에 특이 징후가 없다고 국회 정보위원회에 보고했다는 기사.",
    press: "서울신문",
    domain: "seoul.co.kr",
    publishedAt: "2020-04-21T18:11:00+09:00",
  },
  {
    day: 5,
    url: "https://www.newdaily.co.kr/site/data/html/2020/04/26/2020042600027.html",
    title: "홍콩발 ‘김정은 사망’ 보도에… 청와대 “별도 대응 안 해”",
    description: "홍콩 매체에서 나온 김정은 사망 보도에 청와대가 따로 대응하지 않겠다고 밝혔다는 기사.",
    press: "뉴데일리",
    domain: "newdaily.co.kr",
    publishedAt: "2020-04-26T13:13:00+09:00",
  },
  {
    day: 11,
    url: "https://kpinews.kr/newsView/179546207393316",
    title: "\"김정은 비료공장 준공식 참석\"…20일 만에 공식활동 시작",
    description: "조선중앙통신을 인용해 김정은이 노동절에 순천 비료공장 준공식에 참석했다고 전한 기사.",
    press: "KPI뉴스",
    domain: "kpinews.kr",
    publishedAt: "2020-05-02T06:56:00+09:00",
  },
  {
    day: 11,
    url: "https://www.ytn.co.kr/_ln/0101_202005020906313647",
    title: "김정은 20일 만에 공개활동...사진 속 건강한 모습",
    description: "김정은이 20일 만에 공개석상에 나왔고 공개된 사진 속 모습이 건강해 보였다는 보도.",
    press: "YTN",
    domain: "ytn.co.kr",
    publishedAt: "2020-05-02T09:06:00+09:00",
  },
  {
    day: 11,
    url: "https://mobile.newsis.com/view/NISX20200502_0001012247",
    title: "잠행 깬 김정은, 20일만에 공개활동…비료공장 준공식 참석(종합2보)",
    description: "김정은이 20일간의 잠행을 깨고 비료공장 준공식에 참석했다는 북한 매체 보도를 정리한 기사.",
    press: "뉴시스",
    domain: "newsis.com",
    publishedAt: "2020-05-02T10:07:00+09:00",
  },
];

// 백신 맞으면 자석이 붙는다 (2021년 6월): 0일 언론 검증 → 3일 정부 팩트체크
const VACCINE_MAGNET: DemoArticle[] = [
  {
    day: 0,
    url: "https://www.segye.com/newsView/20210606503299",
    title: "\"코로나19 백신 접종 뒤 '자석 인간'이 되었다고요?\"",
    description: "백신에는 자성을 띠는 성분이 없어 접종 뒤 몸에 자석이 붙을 수 없다는 전문가 설명을 전한 기사.",
    press: "세계일보",
    domain: "segye.com",
    publishedAt: "2021-06-06T10:18:00+09:00",
  },
  {
    day: 3,
    url: "https://www.korea.kr/news/policyNewsView.do?newsId=148888514",
    title: "[사실은 이렇습니다] 백신 접종하면 자석이 몸에 붙는다?",
    description: "식약처가 공개한 백신 성분 정보를 근거로 자석이 붙는다는 주장을 허위정보로 바로잡은 정부 팩트체크.",
    press: "정책브리핑",
    domain: "korea.kr",
    publishedAt: "2021-06-09T09:00:00+09:00",
  },
];

const SCENARIOS = [
  { keyword: "김정은", articles: KIM_JONG_UN },
  { keyword: "자석", articles: VACCINE_MAGNET },
];

// 시나리오에 없는 주장은 끝까지 기사가 나오지 않는 소문으로 다룬다.
export class MockNewsProvider implements NewsProvider {
  async search(query: string, { claimCreatedAt, now }: SearchContext): Promise<NewsArticle[]> {
    const elapsedDays = (now.getTime() - claimCreatedAt.getTime()) / DAY_MS;

    return SCENARIOS.filter(({ keyword }) => query.includes(keyword))
      .flatMap(({ articles }) => articles)
      .filter(({ day }) => day <= elapsedDays)
      .map(({ url, title, description, press, domain, publishedAt }) => ({
        url,
        title,
        description,
        press,
        domain,
        publishedAt,
      }));
  }
}
