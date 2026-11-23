import type { Correction } from "./correction";
import type { Stage } from "./stage-labels";

// 4단계에서 기사 검색이 붙기 전까지 화면 모양을 보여주는 예시다.
// 언론사와 기사는 모두 가상이며, 실제 기사 문장을 쓰지 않는다.
export type Relation = "refutes" | "supports" | "pending";

export type SampleArticle = {
  press: string;
  date: string;
  summary: string;
  relation: Relation;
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
    id: "sample-refuted",
    text: "○○ 음료를 매일 마시면 키가 10cm 큰다",
    stage: "REFUTED_MULTI",
    createdAt: "2026-10-20T09:00:00+09:00",
    followers: 12,
    correction: {
      explanation:
        "보도에 따르면 음료만으로 키가 크는 효과는 확인되지 않았어요. 제조사도 광고 문구의 근거가 부족했다며 내용을 바로잡았어요.",
      signals: ["promotion", "sensational"],
    },
    articles: [
      {
        press: "가상일보",
        date: "2026-10-28T10:00:00+09:00",
        summary: "전문가들이 음료만으로 키가 크는 효과는 확인되지 않았다고 설명했다.",
        relation: "refutes",
      },
      {
        press: "예시뉴스",
        date: "2026-10-27T15:00:00+09:00",
        summary: "제조사가 광고 문구의 근거가 부족했다며 내용을 바로잡았다.",
        relation: "refutes",
        isCorrection: true,
      },
      {
        press: "모의신문",
        date: "2026-10-21T08:00:00+09:00",
        summary: "해당 음료가 학생들 사이에서 화제가 되고 있다고 전했다.",
        relation: "pending",
      },
    ],
    timeline: [
      { date: "2026-10-20T09:00:00+09:00", message: "게시물을 등록했어요" },
      { date: "2026-10-21T08:00:00+09:00", message: "관련 기사를 찾았어요" },
      { date: "2026-10-27T15:00:00+09:00", message: "정정보도가 나왔어요" },
      { date: "2026-10-28T10:00:00+09:00", message: "단계가 바뀌었어요. 지금은 여러 언론이 반박" },
    ],
  },
  {
    id: "sample-mixed",
    text: "내년부터 가상시의 등교 시간이 오전 10시로 바뀐다",
    stage: "MIXED",
    createdAt: "2026-10-25T18:00:00+09:00",
    followers: 5,
    correction: {
      explanation:
        "등교 시간 변경안이 논의 중이라는 보도가 있지만, 교육 당국 관계자는 확정된 내용이 없다고 밝혔어요. 보도가 엇갈려서 더 지켜봐야 해요.",
      signals: ["no_source", "hearsay"],
    },
    articles: [
      {
        press: "샘플경제",
        date: "2026-10-27T11:00:00+09:00",
        summary: "등교 시간 변경안이 논의되고 있다고 보도했다.",
        relation: "supports",
      },
      {
        press: "가상일보",
        date: "2026-10-26T09:00:00+09:00",
        summary: "교육 당국 관계자가 확정된 내용은 없다고 밝혔다고 전했다.",
        relation: "refutes",
      },
    ],
    timeline: [
      { date: "2026-10-25T18:00:00+09:00", message: "게시물을 등록했어요" },
      { date: "2026-10-27T11:00:00+09:00", message: "단계가 바뀌었어요. 지금은 보도가 엇갈려요" },
    ],
  },
];
