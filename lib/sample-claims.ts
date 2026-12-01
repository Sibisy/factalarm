import type { Correction } from "./correction";
import type { Stage } from "./stage-labels";

// 홈 화면 예시. 실제로 있었던 소문과 실제 기사로 만들었다.
// 기사 제목·언론사·날짜·링크는 2026-11-30에 원문 페이지에서 확인했다 (lib/news/mock.ts와 같은 기사).
// summary와 설명은 원문을 베끼지 않고 직접 쓴 한 줄이다.
export type Relation = "refutes" | "supports" | "pending";

export type SampleArticle = {
  press: string;
  date: string;
  summary: string;
  relation: Relation;
  url?: string;
  title?: string;
  isCorrection?: boolean;
};

export type TimelineItem = { date: string; message: string };

export type SampleClaim = {
  id: string;
  text: string;
  stage: Stage;
  createdAt: string;
  followers: number;
  articles: SampleArticle[];
  timeline: TimelineItem[];
  correction: Correction;
};

export const SAMPLE_CLAIMS: SampleClaim[] = [
  {
    id: "sample-kim-jong-un",
    text: "김정은이 수술을 받은 뒤 사망했다",
    stage: "REFUTED_MULTI",
    createdAt: "2020-04-21T09:00:00+09:00",
    followers: 0,
    correction: {
      explanation:
        "보도에 따르면 청와대와 국정원은 김정은에게 특별한 건강 이상 징후가 없다고 밝혔어요. 5월 1일에는 비료공장 준공식에 참석한 모습이 북한 매체를 통해 공개됐어요.",
      signals: ["anonymous_tip", "hearsay"],
    },
    articles: [
      {
        press: "뉴시스",
        date: "2020-05-02T10:07:00+09:00",
        summary: "김정은이 20일 만에 비료공장 준공식에 나왔다는 북한 매체 보도를 정리했다.",
        relation: "refutes",
        url: "https://mobile.newsis.com/view/NISX20200502_0001012247",
        title: "잠행 깬 김정은, 20일만에 공개활동…비료공장 준공식 참석(종합2보)",
      },
      {
        press: "YTN",
        date: "2020-05-02T09:06:00+09:00",
        summary: "20일 만의 공개활동 사진에서 김정은이 건강해 보였다고 전했다.",
        relation: "refutes",
        url: "https://www.ytn.co.kr/_ln/0101_202005020906313647",
        title: "김정은 20일 만에 공개활동...사진 속 건강한 모습",
      },
      {
        press: "서울신문",
        date: "2020-04-21T18:11:00+09:00",
        summary: "국정원이 김정은 건강에 특이 징후가 없다고 국회에 보고했다고 전했다.",
        relation: "refutes",
        url: "https://m.seoul.co.kr/news/2020/04/21/20200421500203",
        title: "국정원 “김정은 위독? 건강 특이징후 없다”…국회에 보고",
      },
      {
        press: "뉴시스",
        date: "2020-04-21T15:49:00+09:00",
        summary: "청와대가 김정은이 지방에 머물며 정상적으로 활동하고 있다고 밝혔다.",
        relation: "refutes",
        url: "https://mobile.newsis.com/view/NISX20200421_0001001310",
        title: "김정은 건강이상설에 靑 \"정상 활동 중…측근과 지방 체류\"(종합2보)",
      },
      {
        press: "뉴데일리",
        date: "2020-04-21T12:54:00+09:00",
        summary: "CNN의 김정은 위중설 보도와 이를 부인한 청와대 입장을 함께 전했다.",
        relation: "pending",
        url: "https://www.newdaily.co.kr/site/data/html/2020/04/21/2020042100132.html",
        title: "CNN “김정은 위중한 상태”… 청와대 “북한 특이동향 없다”",
      },
    ],
    timeline: [
      { date: "2020-04-21T09:00:00+09:00", message: "게시물을 등록했어요" },
      { date: "2020-04-21T18:11:00+09:00", message: "새 기사 3건을 찾았어요" },
      { date: "2020-04-21T18:11:00+09:00", message: "단계가 바뀌었어요. 지금은 여러 언론이 반박" },
      { date: "2020-05-02T10:07:00+09:00", message: "새 기사 2건을 찾았어요" },
    ],
  },
  {
    id: "sample-vaccine-magnet",
    text: "코로나 백신을 맞으면 팔에 자석이 붙는다",
    stage: "OFFICIAL_REFUTED",
    createdAt: "2021-06-05T09:00:00+09:00",
    followers: 0,
    correction: {
      explanation:
        "보도에 따르면 코로나19 백신에는 자석에 붙는 성분이 들어 있지 않아요. 정부 팩트체크도 식약처가 공개한 성분 정보를 근거로 이 주장을 바로잡았어요.",
      signals: ["no_source", "sensational"],
    },
    articles: [
      {
        press: "정책브리핑",
        date: "2021-06-09T09:00:00+09:00",
        summary: "식약처가 공개한 백신 성분 정보를 근거로 자석 주장을 바로잡았다.",
        relation: "refutes",
        url: "https://www.korea.kr/news/policyNewsView.do?newsId=148888514",
        title: "[사실은 이렇습니다] 백신 접종하면 자석이 몸에 붙는다?",
      },
      {
        press: "세계일보",
        date: "2021-06-06T10:18:00+09:00",
        summary: "백신에 자성을 띠는 성분이 없어 자석이 붙을 수 없다는 전문가 설명을 전했다.",
        relation: "refutes",
        url: "https://www.segye.com/newsView/20210606503299",
        title: "\"코로나19 백신 접종 뒤 '자석 인간'이 되었다고요?\"",
      },
    ],
    timeline: [
      { date: "2021-06-05T09:00:00+09:00", message: "게시물을 등록했어요" },
      { date: "2021-06-06T10:18:00+09:00", message: "단계가 바뀌었어요. 지금은 반박 보도 1곳" },
      { date: "2021-06-09T09:00:00+09:00", message: "단계가 바뀌었어요. 지금은 공식 발표로 반박됨" },
    ],
  },
];

// 예시는 마지막 기사가 나온 날까지 따라간 것으로 센다.
export function getSampleLastDate(claim: Pick<SampleClaim, "createdAt" | "articles">): Date {
  const times = claim.articles.map(({ date }) => Date.parse(date));
  return new Date(Math.max(Date.parse(claim.createdAt), ...times));
}
