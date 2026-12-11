import type { Correction } from "./correction";
import type { Stage } from "./stage-labels";

// 홈 화면 예시. 시연용 가상 데이터로 만들었다 (lib/news/mock.ts와 같은 가상 기사).
// 사람, 언론사, 기사, 링크는 모두 지어낸 것이다. 실제 언론사 이름이나 실제 기사 문장은 쓰지 않는다.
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
    id: "sample-bakery-cookie",
    text: "성심당에서 두바이 쫀득 쿠키를 판다",
    stage: "OFFICIAL_REFUTED",
    createdAt: "2026-11-02T09:00:00+09:00",
    followers: 0,
    correction: {
      explanation:
        "처음 판매 소식을 전한 언론사가 이틀 뒤 정정보도를 냈어요. 가게 측도 이 쿠키를 판 적이 없다고 밝혔고, SNS에 퍼진 사진은 AI로 만든 이미지로 확인됐어요.",
      signals: ["no_source", "hearsay"],
    },
    articles: [
      {
        press: "모의신문",
        date: "2026-11-04T09:00:00+09:00",
        summary: "가게가 공식 입장문에서 판 적이 없고, 퍼진 사진은 AI로 만든 이미지라고 밝혔다.",
        relation: "refutes",
        url: "https://moui.example.com/news/dujjonku-ai-image",
        title: "성심당 공식 입장문 \"두바이 쫀득 쿠키 판매한 적 없다\"… SNS 사진은 AI로 만든 것",
      },
      {
        press: "예시뉴스",
        date: "2026-11-04T09:00:00+09:00",
        summary: "앞선 판매 보도가 사실이 아니어서 바로잡는다고 밝혔다.",
        relation: "refutes",
        url: "https://yesi.example.com/news/dujjonku-correction",
        title: "[정정보도] 성심당 두바이 쫀득 쿠키 판매 보도를 바로잡습니다",
        isCorrection: true,
      },
      {
        press: "예시뉴스",
        date: "2026-11-03T09:00:00+09:00",
        summary: "SNS 사진을 바탕으로 판매가 시작됐다고 전했다.",
        relation: "supports",
        url: "https://yesi.example.com/news/dujjonku-launch",
        title: "성심당, 두바이 쫀득 쿠키 판매 시작… 벌써 오픈런 조짐",
      },
      {
        press: "가상일보",
        date: "2026-11-02T09:00:00+09:00",
        summary: "SNS 사진이 퍼졌지만 가게 측 확인은 아직 없다고 전했다.",
        relation: "pending",
        url: "https://gasang.example.com/news/dujjonku-sns",
        title: "\"성심당에 두쫀쿠 나왔다\" SNS 사진 화제, 가게 측 확인은 아직",
      },
    ],
    timeline: [
      { date: "2026-11-02T09:00:00+09:00", message: "게시물을 등록했어요" },
      { date: "2026-11-02T09:00:00+09:00", message: "새 기사 1건을 찾았어요" },
      { date: "2026-11-03T09:00:00+09:00", message: "단계가 바뀌었어요. 지금은 사실이라는 보도 1곳" },
      { date: "2026-11-04T09:00:00+09:00", message: "정정보도가 나왔어요" },
      { date: "2026-11-04T09:00:00+09:00", message: "단계가 바뀌었어요. 지금은 공식 발표로 반박됨" },
    ],
  },
  {
    id: "sample-vaccine-magnet",
    text: "코로나 백신을 맞으면 팔에 자석이 붙는다",
    stage: "OFFICIAL_REFUTED",
    createdAt: "2026-11-16T09:00:00+09:00",
    followers: 0,
    correction: {
      explanation:
        "백신에는 자석에 붙는 성분이 없다는 전문가 설명이 보도됐어요. 정부 브리핑도 공개된 성분 정보를 근거로 이 주장을 바로잡았어요.",
      signals: ["no_source", "sensational"],
    },
    articles: [
      {
        press: "가상정책브리핑",
        date: "2026-11-19T09:00:00+09:00",
        summary: "공개된 백신 성분 정보를 근거로 자석 주장을 바로잡았다.",
        relation: "refutes",
        url: "https://briefing.example.com/factcheck/vaccine-magnet",
        title: "[사실은 이래요] 백신 접종하면 자석이 몸에 붙나요?",
      },
      {
        press: "가상일보",
        date: "2026-11-16T09:00:00+09:00",
        summary: "백신에 자석에 붙는 성분이 없다는 전문가 설명을 전했다.",
        relation: "refutes",
        url: "https://gasang.example.com/news/vaccine-magnet",
        title: "백신 맞으면 자석이 붙는다? 전문가 \"자석에 붙는 성분 없어\"",
      },
    ],
    timeline: [
      { date: "2026-11-16T09:00:00+09:00", message: "게시물을 등록했어요" },
      { date: "2026-11-16T09:00:00+09:00", message: "단계가 바뀌었어요. 지금은 반박 보도 1곳" },
      { date: "2026-11-19T09:00:00+09:00", message: "단계가 바뀌었어요. 지금은 공식 발표로 반박됨" },
    ],
  },
];

// 예시는 마지막 기사가 나온 날까지 따라간 것으로 센다.
export function getSampleLastDate(claim: Pick<SampleClaim, "createdAt" | "articles">): Date {
  const times = claim.articles.map(({ date }) => Date.parse(date));
  return new Date(Math.max(Date.parse(claim.createdAt), ...times));
}
