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
    id: "sample-singer-rumor",
    text: "가수 다온별이 사고로 사망했다",
    stage: "REFUTED_MULTI",
    createdAt: "2026-11-02T09:00:00+09:00",
    followers: 0,
    correction: {
      explanation:
        "보도에 따르면 다온별 측 관계자가 사망설은 사실과 다르다고 밝혔어요. 8일째에는 다온별이 음악 방송 무대에 직접 오른 모습이 여러 언론에 보도됐어요.",
      signals: ["anonymous_tip", "hearsay"],
      spot: {
        rows: [
          { label: "누구", rumor: "가수 다온별", actual: "가수 다온별", differs: false, why: "", sources: [] },
          {
            label: "무엇",
            rumor: "사고로 사망했다",
            actual: "건강하게 지내고 있음",
            differs: true,
            why: "소속사 관계자가 사망설은 사실과 다르다고 밝혔어요.",
            sources: ["예시뉴스"],
          },
          {
            label: "누가 말했나",
            rumor: "(언급 없음)",
            actual: "다온별 측 관계자",
            differs: true,
            why: "소문에는 누가 확인한 말인지가 없었어요.",
            sources: ["예시뉴스"],
          },
          {
            label: "그 뒤",
            rumor: "(언급 없음)",
            actual: "8일째 음악 방송 무대에 오름",
            differs: true,
            why: "그 뒤에 나온 소식이 사망설과 맞지 않아요.",
            sources: ["모의신문", "허구타임스"],
          },
        ],
      },
    },
    articles: [
      {
        press: "허구타임스",
        date: "2026-11-10T09:00:00+09:00",
        summary: "공개된 무대 사진이 이번 주에 찍힌 것으로 확인됐다고 전했다.",
        relation: "refutes",
        url: "https://hugu.example.com/news/daonbyeol-photo",
        title: "현장 사진 확인해 보니 이번 주 무대 맞아",
      },
      {
        press: "샘플경제",
        date: "2026-11-10T09:00:00+09:00",
        summary: "다른 매체 보도를 인용해 다온별의 무대 소식을 전했다.",
        relation: "refutes",
        url: "https://sample.example.com/news/daonbyeol-stage",
        title: "[속보] 다온별 음악 방송 무대, 사망설 일축",
      },
      {
        press: "모의신문",
        date: "2026-11-10T09:00:00+09:00",
        summary: "다온별이 음악 방송 무대에 직접 올랐다고 전했다.",
        relation: "refutes",
        url: "https://moui.example.com/news/daonbyeol-stage",
        title: "다온별, 음악 방송 무대 올라 사망설 일축",
      },
      {
        press: "예시뉴스",
        date: "2026-11-05T09:00:00+09:00",
        summary: "소속사 관계자가 사망설은 사실과 다르다고 밝혔다.",
        relation: "refutes",
        url: "https://yesi.example.com/news/daonbyeol-agency",
        title: "다온별 측 관계자 \"사망설은 사실과 달라, 건강하게 지내\"",
      },
      {
        press: "가상일보",
        date: "2026-11-02T09:00:00+09:00",
        summary: "SNS에 사망설이 퍼졌지만 확인된 내용은 없다고 전했다.",
        relation: "pending",
        url: "https://gasang.example.com/news/daonbyeol-rumor",
        title: "가수 다온별 사망설 온라인 확산, 확인된 내용은 없어",
      },
    ],
    timeline: [
      { date: "2026-11-02T09:00:00+09:00", message: "게시물을 등록했어요" },
      { date: "2026-11-02T09:00:00+09:00", message: "새 기사 1건을 찾았어요" },
      { date: "2026-11-05T09:00:00+09:00", message: "단계가 바뀌었어요. 지금은 반박 보도 1곳" },
      { date: "2026-11-10T09:00:00+09:00", message: "새 기사 3건을 찾았어요" },
      { date: "2026-11-10T09:00:00+09:00", message: "단계가 바뀌었어요. 지금은 여러 언론이 반박" },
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
        "보도에 따르면 백신에는 자석에 붙는 성분이 들어 있지 않아요. 정부 브리핑도 공개된 성분 정보를 근거로 이 주장을 바로잡았어요.",
      signals: ["no_source", "sensational"],
      spot: {
        rows: [
          { label: "대상", rumor: "코로나 백신", actual: "코로나 백신", differs: false, why: "", sources: [] },
          {
            label: "무엇",
            rumor: "팔에 자석이 붙는다",
            actual: "자석에 붙는 성분 없음",
            differs: true,
            why: "공개된 성분 정보에 자석에 붙는 성분이 없어요.",
            sources: ["가상정책브리핑", "가상일보"],
          },
          { label: "어디에", rumor: "팔", actual: "팔", differs: false, why: "", sources: [] },
          {
            label: "근거",
            rumor: "(언급 없음)",
            actual: "공개된 백신 성분 정보",
            differs: true,
            why: "소문에는 무엇을 보고 한 말인지가 없었어요.",
            sources: ["가상정책브리핑"],
          },
        ],
      },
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
