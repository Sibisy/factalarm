import { describe, expect, it } from "vitest";
import { countForCollection, evaluateTitles, TITLES, type TitleStats } from "./catalog";
import {
  cappedDailyCount,
  isFriday13,
  isMidnight,
  isOwlHour,
  kstDate,
  kstWeekKey,
  longestStreak,
  seasonCount,
} from "./stats";

const EMPTY: TitleStats = {
  hasAccount: false,
  nicknameSet: false,
  inSchool: false,
  createdSchool: false,
  profilePublicEver: false,
  pushOnEver: false,
  equippedEver: false,
  inviteShared: false,
  logoTap: false,
  notFound: false,
  midnight: false,
  owl: false,
  hintTap: false,
  friday13: false,
  unfollows: 0,
  claims: 0,
  aprilFool: false,
  newYear: false,
  seasons: 0,
  officialOnMine: false,
  follows: 0,
  judgedFollowed: 0,
  firstFollows: 0,
  firstFollowsSchool: 0,
  receivedTotal: 0,
  receivedMax: 0,
  otherSchools: 0,
  shares: 0,
  resultPushes: 0,
  maxStreak: 0,
  visitDays: 0,
  daysSinceJoin: 0,
  invited: 0,
  schoolMembers: 0,
  schoolTop5: false,
  schoolTop1Weeks: 0,
  acceptedDisputes: 0,
  gamePlayed: 0,
  gameReach: 0,
  judgments: 0,
  judgedSame: 0,
  spotClears: 0,
  bestRank: null,
};

describe("칭호 목록", () => {
  it("등급별 개수가 문서와 같다", () => {
    const by = (tier: string) => TITLES.filter((t) => t.tier === tier).length;
    expect([by("bronze"), by("silver"), by("gold"), by("platinum"), by("diamond"), by("special")]).toEqual([
      12, 15, 22, 17, 6, 3,
    ]);
    expect(by("admin")).toBe(3);
    expect(TITLES).toHaveLength(78);
  });

  it("아이디와 이름이 겹치지 않는다", () => {
    expect(new Set(TITLES.map((t) => t.id)).size).toBe(TITLES.length);
    expect(new Set(TITLES.map((t) => t.name)).size).toBe(TITLES.length);
  });

  it("띄어쓰기는 마지막 장만 있다", () => {
    // 관리자 칭호는 띄어쓰기를 그대로 둔다
    expect(TITLES.filter((t) => t.tier !== "admin" && t.name.includes(" ")).map((t) => t.name)).toEqual(["마지막 장"]);
  });

  it("숨은 칭호는 14개이고 모두 힌트가 있다", () => {
    const hidden = TITLES.filter((t) => t.hidden);
    expect(hidden).toHaveLength(14);
    expect(hidden.every((t) => t.hint)).toBe(true);
  });
});

describe("칭호 조건", () => {
  it("아무것도 안 했으면 칭호가 없다", () => {
    expect(evaluateTitles(EMPTY, []).size).toBe(0);
  });

  it("숫자를 채우면 등급마다 칭호를 준다", () => {
    const owned = evaluateTitles({ ...EMPTY, hasAccount: true, follows: 30, claims: 10 }, []);
    expect([...owned].sort()).toEqual(
      ["member", "curious-youth", "fact-tracker", "teenager", "fact-hunter"].sort(),
    );
  });

  it("관리자가 주는 칭호와 대항전 칭호는 자동으로 주지 않는다", () => {
    const owned = evaluateTitles({ ...EMPTY, follows: 1000 }, []);
    expect(owned.has("first-step")).toBe(false);
    expect(owned.has("legend-member")).toBe(false);
  });

  it("칭호 모으기는 마스터 칭호를 빼고 센다", () => {
    expect(countForCollection(new Set(["member", "first-step", "student"]))).toBe(2);
  });

  it("칭호를 15개 모으면 칭호수집가까지 한 번에 준다", () => {
    const stats: TitleStats = {
      ...EMPTY,
      hasAccount: true,
      nicknameSet: true,
      inSchool: true,
      createdSchool: true,
      profilePublicEver: true,
      pushOnEver: true,
      equippedEver: true,
      inviteShared: true,
      logoTap: true,
      claims: 10,
      follows: 30,
      receivedTotal: 5,
      maxStreak: 7,
      shares: 3,
    };
    const owned = evaluateTitles(stats, []);
    expect(countForCollection(owned)).toBeGreaterThanOrEqual(15);
    expect(owned.has("collector")).toBe(true);
  });

  it("랭킹이 없으면 랭킹 칭호를 주지 않는다", () => {
    expect(evaluateTitles({ ...EMPTY, bestRank: null }, []).has("ranker")).toBe(false);
    expect(evaluateTitles({ ...EMPTY, bestRank: 1 }, []).has("champion")).toBe(true);
  });
});

describe("칭호 숫자 계산", () => {
  it("한국 시간으로 날짜를 나눈다", () => {
    expect(kstDate("2026-12-01T15:30:00Z")).toBe("2026-12-02");
    expect(kstDate("2026-12-01T14:59:00Z")).toBe("2026-12-01");
  });

  it("소문은 하루 5개까지만 센다", () => {
    const sameDay = Array.from({ length: 8 }, () => "2026-12-02T01:00:00Z");
    expect(cappedDailyCount([...sameDay, "2026-12-03T01:00:00Z"])).toBe(6);
  });

  it("가장 긴 연속 접속을 센다", () => {
    expect(longestStreak(["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-05", "2026-12-02"])).toBe(3);
    expect(longestStreak([])).toBe(0);
  });

  it("계절을 센다", () => {
    expect(seasonCount(["2026-03-10T03:00:00Z", "2026-07-10T03:00:00Z", "2026-12-10T03:00:00Z", "2027-01-10T03:00:00Z"])).toBe(3);
  });

  it("13일의 금요일, 새벽, 자정을 알아본다", () => {
    expect(isFriday13("2027-08-13")).toBe(true);
    expect(isFriday13("2026-12-13")).toBe(false);
    expect(isOwlHour("2026-12-01T17:30:00Z")).toBe(true); // 한국 02:30
    expect(isOwlHour("2026-12-01T21:00:00Z")).toBe(false); // 한국 06:00
    expect(isMidnight("2026-12-01T15:00:20Z")).toBe(true); // 한국 00:00:20
    expect(isMidnight("2026-12-01T14:59:45Z")).toBe(true); // 한국 23:59:45
    expect(isMidnight("2026-12-01T15:02:00Z")).toBe(false);
  });

  it("주는 한국 시간 월요일로 묶는다", () => {
    expect(kstWeekKey("2026-12-02T03:00:00Z")).toBe("2026-11-30");
    expect(kstWeekKey("2026-12-06T16:00:00Z")).toBe("2026-12-07");
  });
});
