import type { SignalCode } from "../correction";
import { indexesWhere, type Segment } from "./score";
import type { PublicCard, Verdict } from "./types";

// 진실 혹은 거짓 문제. 모두 시연용 가상 데이터다 (기관이 실제 데이터를 원하지 않음, 2026-12-03).
// 지역·학교·기관은 ○○로 가리고, 실제 언론사 이름이나 실제 기사 문장은 쓰지 않는다.
// 정답이 들어 있어서 서버(페이지·API)에서만 불러온다. 화면에는 toPublicCard로 문장만 보낸다.
//
// clue: 진실/거짓을 가려 주는 단서. trap: 눈에 띄지만 판단의 근거가 아닌 곳 (속기 쉬운 곳).
// signals는 바로잡기 카드와 같은 특징 목록(lib/correction.ts)을 쓴다. 진실인 문제는 비워 둔다.

export type GameCard = {
  id: string;
  truth: Verdict;
  from: string;
  segments: Segment[];
  explanation: string;
  source: string;
  signals: SignalCode[];
};

export const GAME_CARDS: GameCard[] = [
  {
    id: "free-bus",
    truth: "진실",
    from: "반 단체 채팅방",
    segments: [
      { text: "[속보] 내일 하루 ○○시 시내버스 전 노선 " },
      { text: "무료!!", trap: true },
      { text: " 대중교통의 날 행사래. " },
      { text: "시청 누리집 공지사항에 올라와 있어", clue: true },
    ],
    explanation: "'속보'랑 '무료!!'는 가짜 같지만, 확인할 수 있는 공식 경로가 적혀 있고 실제로 시청 공지와 같았어요. 말투와 사실 여부는 따로 봐야 해요.",
    source: "○○시청 누리집 공지 (가상)",
    signals: [],
  },
  {
    id: "coffee-study",
    truth: "거짓",
    from: "인스타그램 카페 계정",
    segments: [
      { text: "○○대학교병원 " },
      { text: "연구팀 발표", clue: true },
      { text: ": 하루 커피 5잔이면 수험생 집중력 " },
      { text: "40% 향상", clue: true },
      { text: ". 시험 기간 필수 루틴 " },
      { text: "#카페추천 #할인코드", clue: true },
    ],
    explanation: "어떤 연구인지 제목도 날짜도 없고, 병원은 그런 연구가 없다고 밝혔어요. 해시태그를 보면 광고 계정이라는 걸 알 수 있어요.",
    source: "○○대학교병원 홍보실 해명 (가상)",
    signals: ["promotion", "no_source"],
  },
  {
    id: "first-snow",
    truth: "진실",
    from: "뉴스 앱 알림",
    segments: [
      { text: "가상일보 · 2026.12.01.", clue: true },
      { text: " 토요일 새벽 중부지방 " },
      { text: "첫눈", trap: true },
      { text: " 가능성, 예보관 \"쌓이지는 않을 듯\" " },
      { text: "(예보 원문 보기)", clue: true },
    ],
    explanation: "언론사와 날짜, 예보 원문 링크까지 있었어요. 설레는 소식이라고 해서 가짜인 건 아니에요.",
    source: "○○ 기상 예보 원문 (가상)",
    signals: [],
  },
  {
    id: "lunch-plastic",
    truth: "거짓",
    from: "익명 SNS 계정",
    segments: [
      { text: "[긴급] ", clue: true },
      { text: "○○고 급식에서 플라스틱 조각 나옴;; 애들 다 먹었대. " },
      { text: "빨리 공유해!!!", clue: true },
      { text: " (영상 구석 촬영일 " },
      { text: "2022.05.13", clue: true },
      { text: ")" },
    ],
    explanation: "몇 년 전 영상을 지금 일처럼 다시 올렸어요. '긴급', '빨리 공유해'는 생각하기 전에 먼저 퍼뜨리게 만드는 말이에요.",
    source: "○○교육청 사실 확인 공지 (가상)",
    signals: ["recycled_media", "sensational"],
  },
  {
    id: "exam-change",
    truth: "거짓",
    from: "친구가 보낸 메시지",
    segments: [
      { text: "우리 반 애 사촌 형이 교육청 다니는데", clue: true },
      { text: " 이번 기말고사 " },
      { text: "전 과목 서술형", trap: true },
      { text: "으로 바뀐대. 아직 공지는 안 났는데 " },
      { text: "확실하대", clue: true },
    ],
    explanation: "누가 말했는지 확인할 수 없는 건너 건너 들은 이야기예요. 학교와 교육청 모두 그런 계획이 없다고 했어요.",
    source: "○○중학교 교무부 안내 (가상)",
    signals: ["hearsay", "anonymous_tip"],
  },
  {
    id: "short-class",
    truth: "진실",
    from: "반 단체 채팅방",
    segments: [
      { text: "가정통신문 떴다 " },
      { text: "ㄹㅇ 대박", trap: true },
      { text: " 다음 주 수요일 학교 행사 때문에 단축 수업이래 " },
      { text: "(학교 누리집 가정통신문 12월 2일자)", clue: true },
    ],
    explanation: "말투는 가볍지만 어디서 확인할 수 있는지 정확히 적혀 있었고, 실제 가정통신문과 같았어요.",
    source: "○○중학교 가정통신문 (가상)",
    signals: [],
  },
  {
    id: "park-closing",
    truth: "거짓",
    from: "유튜브 쇼츠 댓글",
    segments: [
      { text: "○○랜드 다음 달 폐장 확정이래. 뉴스 캡처 첨부함 " },
      { text: "(캡처 속 날짜 2019.03.02.)", clue: true },
      { text: " " },
      { text: "출처는 묻지 마셈", clue: true },
    ],
    explanation: "캡처 속 뉴스는 몇 년 전 다른 곳의 이야기였어요. 출처를 묻지 말라는 말은 확인을 막으려는 신호예요.",
    source: "○○랜드 공식 안내 (가상)",
    signals: ["recycled_media", "no_source"],
  },
  {
    id: "road-closed",
    truth: "진실",
    from: "○○구청 공식 계정",
    segments: [
      { text: "[○○구청] " },
      { text: "12월 7일(일) 10시~16시", clue: true },
      { text: " ○○로 일부 구간 " },
      { text: "차량 전면 통제", trap: true },
      { text: ". 마라톤 대회 때문입니다. " },
      { text: "우회로는 구청 누리집 교통 공지 참고", clue: true },
    ],
    explanation: "날짜와 시간, 이유, 더 볼 수 있는 곳까지 적혀 있었어요. '전면 통제'처럼 센 말이 있어도 내용이 구체적이면 확인해 볼 가치가 있어요.",
    source: "○○구청 교통 공지 (가상)",
    signals: [],
  },
  {
    id: "diet-jelly",
    truth: "거짓",
    from: "다이어트 홍보 계정",
    segments: [
      { text: "의사들도 " },
      { text: "숨기는 비밀!", clue: true },
      { text: " 이 젤리 하나면 " },
      { text: "일주일에 5kg", clue: true },
      { text: " 빠짐. " },
      { text: "오늘만 70% 할인", clue: true },
      { text: " 프로필 링크 클릭" },
    ],
    explanation: "누가 숨긴다는 건지, 무엇을 근거로 하는지 없어요. 할인과 링크는 물건을 팔려는 글이라는 단서예요.",
    source: "○○ 소비자 상담 안내 (가상)",
    signals: ["promotion", "sensational"],
  },
  {
    id: "station-danger",
    truth: "거짓",
    from: "단체 채팅방에 퍼진 글",
    segments: [
      { text: "[공유 부탁] ○○역 근처에서 " },
      { text: "학생 납치 시도", trap: true },
      { text: "가 있었대요. " },
      { text: "아는 분 지인이 직접 봤다고", clue: true },
      { text: " 함. " },
      { text: "경찰도 쉬쉬하는 중", clue: true },
    ],
    explanation: "무서운 내용일수록 먼저 퍼지기 쉬워요. 본 사람이 누구인지 알 수 없고, 경찰서는 그런 신고가 없었다고 했어요.",
    source: "○○경찰서 확인 (가상)",
    signals: ["hearsay", "sensational"],
  },
];

export const GAME_CARD_BY_ID = new Map(GAME_CARDS.map((c) => [c.id, c]));

export function toPublicCard(card: GameCard): PublicCard {
  return { id: card.id, from: card.from, segments: card.segments.map((s) => s.text) };
}

export function clueIndexes(card: GameCard): number[] {
  return indexesWhere(card.segments, (s) => s.clue);
}

export function trapIndexes(card: GameCard): number[] {
  return indexesWhere(card.segments, (s) => s.trap);
}
