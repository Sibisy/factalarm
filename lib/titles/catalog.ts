// 칭호 목록과 조건 (docs/TITLES.md). 순수 데이터 + 순수 함수.
// 숨은 칭호 이름이 새지 않게 이 파일은 서버(API)에서만 쓴다. 화면에는 API가 가린 목록을 보낸다.

import { ADMIN_ROLES, ADMIN_TITLE_ID, ROLE_LABEL } from "../admin-roles";
import type { TitleTier } from "./tiers";

// 칭호 조건을 계산하는 데 필요한 숫자들 (lib/titles/server.ts가 DB에서 모은다)
export type TitleStats = {
  hasAccount: boolean;
  nicknameSet: boolean;
  inSchool: boolean;
  createdSchool: boolean;
  profilePublicEver: boolean;
  pushOnEver: boolean;
  equippedEver: boolean;
  inviteShared: boolean;
  logoTap: boolean;
  notFound: boolean;
  midnight: boolean;
  owl: boolean;
  hintTap: boolean;
  friday13: boolean;
  unfollows: number;
  // 내가 올린 소문 (숨김·테스트 빼고, 하루 5개까지)
  claims: number;
  aprilFool: boolean;
  newYear: boolean;
  seasons: number;
  officialOnMine: boolean;
  // 남의 소문에 누른 궁금해요
  follows: number;
  judgedFollowed: number;
  firstFollows: number;
  firstFollowsSchool: number;
  // 내 소문이 받은 궁금해요 (나 빼고)
  receivedTotal: number;
  receivedMax: number;
  otherSchools: number;
  // 공유 (서로 다른 소문 + 링크 복사는 전체에서 1번)
  shares: number;
  resultPushes: number;
  maxStreak: number;
  visitDays: number;
  daysSinceJoin: number;
  invited: number;
  schoolMembers: number;
  schoolTop5: boolean;
  schoolTop1Weeks: number;
  acceptedDisputes: number;
  // 진실 혹은 거짓: 푼 문제 수, 도달한 문제 수 (서로 다른 문제만)
  gamePlayed: number;
  gameReach: number;
  // 틀린 그림 찾기를 정답 보기 없이 다 찾은 서로 다른 소문 수
  spotClears: number;
  // 내 판단 먼저 남기기: 남긴 판단 수, 결과와 같은 방향이었던 판단 수
  judgments: number;
  judgedSame: number;
  // 랭킹은 아직 없다 (null이면 랭킹 칭호는 못 받음)
  bestRank: number | null;
};

export type TitleDef = {
  id: string;
  name: string;
  tier: TitleTier;
  condition: string;
  hidden?: boolean;
  hint?: string;
  // 학교 대항전 칭호 (도감의주인·마지막 장에서 빼고 셈)
  league?: boolean;
  // 관리자가 직접 주는 칭호 (자동으로 주지 않음)
  manual?: boolean;
  // 조건: 지금 숫자로 딸 수 있는지. owned는 이미 가진 칭호(칭호 모으기 칭호에 씀)
  check?: (s: TitleStats, owned: ReadonlySet<string>) => boolean;
  // 진행도 [지금, 목표] (도감에 막대로 보여줌)
  progress?: (s: TitleStats, owned: ReadonlySet<string>) => [number, number];
};

// 숫자 조건을 짧게 쓰기 위한 도우미
function count(pick: (s: TitleStats) => number, goal: number) {
  return {
    check: (s: TitleStats) => pick(s) >= goal,
    progress: (s: TitleStats): [number, number] => [Math.min(pick(s), goal), goal],
  };
}
function flag(pick: (s: TitleStats) => boolean) {
  return { check: (s: TitleStats) => pick(s) };
}

const COLLECTION_EXCLUDED = (t: TitleDef) => t.tier === "special" || t.tier === "admin";

// 칭호 모으기 칭호가 세는 수: 마스터·관리자 칭호는 뺀다
export function countForCollection(owned: ReadonlySet<string>): number {
  return TITLES.filter((t) => owned.has(t.id) && !COLLECTION_EXCLUDED(t)).length;
}

function ownsAll(owned: ReadonlySet<string>, filter: (t: TitleDef) => boolean): [number, number] {
  const targets = TITLES.filter(filter);
  return [targets.filter((t) => owned.has(t.id)).length, targets.length];
}

const SILVER = (t: TitleDef) => t.tier === "silver";
const BRONZE_TO_PLATINUM = (t: TitleDef) =>
  ["bronze", "silver", "gold", "platinum"].includes(t.tier) && !t.league;
const ALL_BUT_SPECIAL = (t: TitleDef) => t.tier !== "special" && t.tier !== "admin" && !t.league;

export const TITLES: TitleDef[] = [
  // ───── 브론즈 ─────
  { id: "member", name: "회원", tier: "bronze", condition: "회원가입하고 처음 로그인하기", ...flag((s) => s.hasAccount) },
  { id: "curious-youth", name: "궁금한청년", tier: "bronze", condition: "소문 처음 올리기", ...count((s) => s.claims, 1) },
  { id: "ranker-step", name: "랭커의첫걸음", tier: "bronze", condition: "프로필 숨기기 끄기", ...flag((s) => s.profilePublicEver) },
  { id: "student", name: "학생", tier: "bronze", condition: "학교 들어가기", ...flag((s) => s.inSchool) },
  { id: "on-air", name: "온에어", tier: "bronze", condition: "알림 켜기", ...flag((s) => s.pushOnEver) },
  { id: "named", name: "이름생성", tier: "bronze", condition: "닉네임 정하기", ...flag((s) => s.nicknameSet) },
  { id: "start", name: "시작", tier: "bronze", condition: "칭호 처음 달기", ...flag((s) => s.equippedEver) },
  { id: "invitation", name: "초대장", tier: "bronze", condition: "학교 초대 메시지 1번 공유하기", ...flag((s) => s.inviteShared) },
  { id: "fidget", name: "만지작", tier: "bronze", condition: "로고 10번 연속 누르기", hidden: true, hint: "그거 누르면 뭐 나와?", ...flag((s) => s.logoTap) },
  { id: "trainee", name: "연습생", tier: "bronze", condition: "진실 혹은 거짓 1문제 풀기", ...count((s) => s.gamePlayed, 1) },
  { id: "intuition", name: "직감", tier: "bronze", condition: "결과가 나오기 전에 내 판단 처음 남기기", ...count((s) => s.judgments, 1) },
  { id: "fickle", name: "변덕쟁이", tier: "bronze", condition: "궁금해요를 눌렀다 취소하기 10번", hidden: true, hint: "궁금했다가, 아니었다가", ...count((s) => s.unfollows, 10) },

  // ───── 실버 ─────
  { id: "fact-tracker", name: "팩트추적자", tier: "silver", condition: "나도 궁금해요 10번 누르기", ...count((s) => s.follows, 10) },
  { id: "teenager", name: "틴에이저", tier: "silver", condition: "소문 10개 올리기 (하루 5개까지 셈)", ...count((s) => s.claims, 10) },
  { id: "school-zone", name: "스쿨존", tier: "silver", condition: "내가 올린 소문이 우리 학교 이번 주 TOP 5에 들기", ...flag((s) => s.schoolTop5) },
  { id: "class-president", name: "반장", tier: "silver", condition: "학교 코드 만들기", ...flag((s) => s.createdSchool) },
  { id: "insider", name: "인싸", tier: "silver", condition: "내가 올린 소문들이 궁금해요를 합쳐서 5개 받기", ...count((s) => s.receivedTotal, 5) },
  { id: "broadcast", name: "방송부", tier: "silver", condition: "알림을 켜고 판정 결과 알림 1번 받기", ...count((s) => s.resultPushes, 1) },
  { id: "attendance", name: "개근상", tier: "silver", condition: "7일 연속 접속하기", ...count((s) => s.maxStreak, 7) },
  { id: "spoiler", name: "스포중독", tier: "silver", condition: "궁금해요 누른 소문 중 3개가 판정 나기", hidden: true, hint: "결말이 궁금해서 못 참겠어", ...count((s) => s.judgedFollowed, 3) },
  { id: "promoter", name: "홍보부장", tier: "silver", condition: "내 초대 링크로 친구 1명이 학교에 들어오기", ...count((s) => s.invited, 1) },
  { id: "owl", name: "올빼미", tier: "silver", condition: "밤 12시~새벽 5시에 소문 상세 화면 열기", hidden: true, hint: "다들 잠든 시간에…", ...flag((s) => s.owl) },
  { id: "sharer", name: "공유쟁이", tier: "silver", condition: "서로 다른 소문 카드 3개 공유하기 (링크 복사는 1번만)", ...count((s) => s.shares, 3) },
  { id: "lost", name: "길잃은자", tier: "silver", condition: "없는 페이지에 들어가기", hidden: true, hint: "여긴 어디지?", ...flag((s) => s.notFound) },
  { id: "magnifier", name: "돋보기", tier: "silver", condition: "틀린 그림 찾기를 정답 보기 없이 다 찾기 (서로 다른 소문 5개)", ...count((s) => s.spotClears, 5) },
  { id: "keen-eye", name: "눈썰미", tier: "silver", condition: "진실 혹은 거짓에서 서로 다른 문제 5개 도달하기", ...count((s) => s.gameReach, 5) },
  { id: "cinderella", name: "신데렐라", tier: "silver", condition: "자정 0시 0분에 앱 보고 있기", hidden: true, hint: "12시 종이 울리면", ...flag((s) => s.midnight) },

  // ───── 골드 ─────
  { id: "fact-hunter", name: "팩트사냥꾼", tier: "gold", condition: "나도 궁금해요 30번 누르기", ...count((s) => s.follows, 30) },
  { id: "chatterbox", name: "수다쟁이", tier: "gold", condition: "소문 20개 올리기 (하루 5개까지 셈)", ...count((s) => s.claims, 20) },
  { id: "top-of-school", name: "전교1등", tier: "gold", condition: "내가 올린 소문이 우리 학교 TOP 5에서 1위 하기", ...count((s) => s.schoolTop1Weeks, 1) },
  { id: "student-head", name: "학생부장", tier: "gold", condition: "내가 만든 학교에 10명 들어오기", ...count((s) => s.schoolMembers, 10) },
  { id: "talk-of-town", name: "화제의인물", tier: "gold", condition: "내가 올린 소문들이 궁금해요를 합쳐서 30개 받기", ...count((s) => s.receivedTotal, 30) },
  { id: "diligence", name: "정근상", tier: "gold", condition: "30일 연속 접속하기", ...count((s) => s.maxStreak, 30) },
  { id: "ending-addict", name: "결말중독", tier: "gold", condition: "궁금해요 누른 소문 중 10개가 판정 나기", ...count((s) => s.judgedFollowed, 10) },
  { id: "marketer", name: "소문난마케터", tier: "gold", condition: "내 초대 링크로 친구 10명이 학교에 들어오기", ...count((s) => s.invited, 10) },
  { id: "megaphone", name: "확성기", tier: "gold", condition: "서로 다른 소문 카드 10개 공유하기", ...count((s) => s.shares, 10) },
  { id: "ranker", name: "랭커", tier: "gold", condition: "전체 랭킹 TOP 10 들기", check: (s) => s.bestRank !== null && s.bestRank <= 10 },
  {
    id: "collector",
    name: "칭호수집가",
    tier: "gold",
    condition: "칭호 15개 모으기",
    check: (_s, owned) => countForCollection(owned) >= 15,
    progress: (_s, owned) => [Math.min(countForCollection(owned), 15), 15],
  },
  { id: "foresight", name: "선견지명", tier: "gold", condition: "남이 올린 소문에 첫 번째로 궁금해요 5번 누르기", hidden: true, hint: "누구보다 빠르게", ...count((s) => s.firstFollows, 5) },
  { id: "nationwide", name: "전국구", tier: "gold", condition: "내 소문에 다른 학교 3곳 사람들이 궁금해요 누르기", ...count((s) => s.otherSchools, 3) },
  { id: "sharp-eye", name: "날카로운눈", tier: "gold", condition: "이의 제기가 관리자에게 3번 받아들여지기", ...count((s) => s.acceptedDisputes, 3) },
  { id: "official", name: "공식발표", tier: "gold", condition: "내가 올린 소문에 공식 자료가 붙기", ...flag((s) => s.officialOnMine) },
  { id: "legend-member", name: "전설의일원", tier: "gold", condition: "학교 대항전 우승 학교에서 그 시즌에 활동하기", league: true },
  { id: "detective", name: "명탐정", tier: "gold", condition: "진실 혹은 거짓 10문제 모두 도달하기", ...count((s) => s.gameReach, 10) },
  { id: "tweezers", name: "족집게", tier: "gold", condition: "결과와 같은 방향으로 판단하기 10번", ...count((s) => s.judgedSame, 10) },
  { id: "april-fool", name: "만우절", tier: "gold", condition: "4월 1일에 소문 올리기", hidden: true, hint: "오늘만큼은 거짓말도…", ...flag((s) => s.aprilFool) },
  { id: "hidden-picture", name: "숨은그림찾기", tier: "gold", condition: "앱 곳곳에 숨긴 문장 하나 눌러보기", hidden: true, hint: "작게 쓰인 글씨를 본 적 있어?", ...flag((s) => s.hintTap) },
  { id: "new-year", name: "새해첫소문", tier: "gold", condition: "1월 1일에 소문 올리기", hidden: true, hint: "새해 첫날, 첫 마디", ...flag((s) => s.newYear) },
  { id: "ominous", name: "불길한예감", tier: "gold", condition: "13일의 금요일에 접속하기", hidden: true, hint: "어딘가 불길한 날", ...flag((s) => s.friday13) },

  // ───── 플래티넘 ─────
  { id: "eye-of-truth", name: "진실의눈", tier: "platinum", condition: "나도 궁금해요 100번 누르기", ...count((s) => s.follows, 100) },
  { id: "source", name: "소문의근원", tier: "platinum", condition: "소문 50개 올리기 (하루 5개까지 셈)", ...count((s) => s.claims, 50) },
  { id: "hall-of-fame", name: "명예의전당", tier: "platinum", condition: "우리 학교 TOP 5에서 서로 다른 주에 1위 3번 하기", ...count((s) => s.schoolTop1Weeks, 3) },
  { id: "council-president", name: "학생회장", tier: "platinum", condition: "내가 만든 학교에 30명 들어오기", ...count((s) => s.schoolMembers, 30) },
  { id: "influencer", name: "인플루언서", tier: "platinum", condition: "내가 올린 소문들이 궁금해요를 합쳐서 100개 받기", ...count((s) => s.receivedTotal, 100) },
  { id: "hundred-days", name: "백일장", tier: "platinum", condition: "100일 연속 접속하기", ...count((s) => s.maxStreak, 100) },
  { id: "end-credits", name: "엔딩크레딧", tier: "platinum", condition: "궁금해요 누른 소문 중 30개가 판정 나기", ...count((s) => s.judgedFollowed, 30) },
  { id: "speaker", name: "스피커", tier: "platinum", condition: "서로 다른 소문 카드 30개 공유하기", ...count((s) => s.shares, 30) },
  { id: "medalist", name: "메달리스트", tier: "platinum", condition: "전체 랭킹 TOP 3 들기", check: (s) => s.bestRank !== null && s.bestRank <= 3 },
  {
    id: "title-expert",
    name: "칭호전문가",
    tier: "platinum",
    condition: "칭호 25개 모으기",
    check: (_s, owned) => countForCollection(owned) >= 25,
    progress: (_s, owned) => [Math.min(countForCollection(owned), 25), 25],
  },
  { id: "prophet", name: "예언자", tier: "platinum", condition: "남이 올린 소문에 첫 번째로 궁금해요 20번 누르기", hidden: true, hint: "누구보다 빠르게, 더 많이", ...count((s) => s.firstFollows, 20) },
  { id: "hot-story", name: "화제작", tier: "platinum", condition: "내가 올린 소문 하나가 궁금해요 20개 받기", ...count((s) => s.receivedMax, 20) },
  {
    id: "silver-lining",
    name: "실버라이닝",
    tier: "platinum",
    condition: "실버 칭호 전부 모으기",
    check: (_s, owned) => {
      const [have, all] = ownsAll(owned, SILVER);
      return have === all;
    },
    progress: (_s, owned) => ownsAll(owned, SILVER),
  },
  {
    id: "first-anniversary",
    name: "1주년",
    tier: "platinum",
    condition: "가입하고 1년 지나기 (그동안 30일 이상 접속)",
    check: (s) => s.daysSinceJoin >= 365 && s.visitDays >= 30,
  },
  { id: "four-seasons", name: "사계절", tier: "platinum", condition: "봄·여름·가을·겨울에 소문을 1개씩 올리기", hidden: true, hint: "봄, 여름, 가을, 그리고…", ...count((s) => s.seasons, 4) },
  { id: "school-guard", name: "학교지킴이", tier: "platinum", condition: "우리 학교 소문 10개에 첫 번째로 궁금해요 누르기", hidden: true, hint: "우리 학교는 내가 먼저 본다", ...count((s) => s.firstFollowsSchool, 10) },
  { id: "legend-lead", name: "전설의주역", tier: "platinum", condition: "학교 대항전 우승 학교에서 활동량 1~5위 하기", league: true },

  // ───── 다이아 ─────
  { id: "first-spark", name: "첫번째불씨", tier: "diamond", condition: "내 초대 링크로 친구 50명이 학교에 들어오기", ...count((s) => s.invited, 50) },
  { id: "eternal-flame", name: "꺼지지않는불", tier: "diamond", condition: "1년 동안 하루도 안 빠지고 접속하기", ...count((s) => s.maxStreak, 365) },
  { id: "wildfire", name: "들불", tier: "diamond", condition: "내가 올린 소문 하나가 궁금해요 100개 받기", ...count((s) => s.receivedMax, 100) },
  { id: "legend-begins", name: "전설의시작", tier: "diamond", condition: "학교 대항전 우승 학교의 개설자", league: true },
  { id: "champion", name: "챔피언", tier: "diamond", condition: "전체 랭킹 1위 하기", check: (s) => s.bestRank === 1 },
  {
    id: "codex-master",
    name: "도감의주인",
    tier: "diamond",
    condition: "대항전 칭호 제외 브론즈~플래티넘 칭호 전부 모으기",
    check: (_s, owned) => {
      const [have, all] = ownsAll(owned, BRONZE_TO_PLATINUM);
      return have === all;
    },
    progress: (_s, owned) => ownsAll(owned, BRONZE_TO_PLATINUM),
  },

  // ───── 마스터 ─────
  { id: "first-step", name: "첫발자국", tier: "special", condition: "관리자가 직접 주는 칭호 (10명까지)", manual: true },
  { id: "reserve-admin", name: "예비관리자", tier: "special", condition: "이의 제기가 20번 이상 받아들여진 사람에게 관리자가 줌", manual: true },
  {
    id: "last-chapter",
    name: "마지막 장",
    tier: "special",
    condition: "모든 칭호 모으기",
    check: (_s, owned) => {
      const [have, all] = ownsAll(owned, ALL_BUT_SPECIAL);
      return have === all;
    },
  },

  // ───── 관리자 (도감에는 안 나옴) ─────
  // 관리자로 임명하거나 단계를 바꾸면 자동으로 붙고, 그 뒤에는 최고 관리자가 칭호 관리에서 직접 주고 뺄 수 있다.
  ...ADMIN_ROLES.map(
    (role): TitleDef => ({
      id: ADMIN_TITLE_ID[role],
      name: ROLE_LABEL[role],
      tier: "admin",
      condition: `${ROLE_LABEL[role]}로 임명되면 받아요`,
      manual: true,
    }),
  ),
];

export const TITLE_BY_ID = new Map(TITLES.map((t) => [t.id, t]));

// 지금 숫자로 딸 수 있는 칭호를 모두 찾는다. 칭호 모으기 칭호 때문에 더 늘지 않을 때까지 반복한다.
export function evaluateTitles(stats: TitleStats, already: Iterable<string>): Set<string> {
  const owned = new Set(already);
  for (let round = 0; round < 5; round++) {
    let added = false;
    for (const title of TITLES) {
      if (owned.has(title.id) || !title.check || title.manual || title.league) continue;
      if (title.check(stats, owned)) {
        owned.add(title.id);
        added = true;
      }
    }
    if (!added) break;
  }
  return owned;
}
