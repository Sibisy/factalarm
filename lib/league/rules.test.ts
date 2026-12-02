import { describe, expect, it } from "vitest";
import {
  activityScore,
  hasActivity,
  leagueAwards,
  leagueStandings,
  previousSeason,
  seasonOf,
  seasonRange,
  type MemberStat,
  type SchoolStat,
} from "./rules";

const member = (id: string, claims: number, follows = 0, shares = 0, joinedAt: string | null = "2026-11-01T00:00:00Z"): MemberStat => ({
  profileId: id,
  joinedAt,
  claims,
  follows,
  shares,
});

describe("시즌", () => {
  it("한국 시간 달로 나눈다", () => {
    expect(seasonOf(new Date("2026-11-30T15:30:00Z"))).toBe("2026-12");
    expect(seasonOf(new Date("2026-11-30T14:59:00Z"))).toBe("2026-11");
  });

  it("시즌은 1일 0시(한국)부터 다음 달 1일 0시 전까지", () => {
    const { start, end } = seasonRange("2026-12");
    expect(start.toISOString()).toBe("2026-11-30T15:00:00.000Z");
    expect(end.toISOString()).toBe("2026-12-31T15:00:00.000Z");
    expect(previousSeason("2027-01")).toBe("2026-12");
    expect(previousSeason("2026-12")).toBe("2026-11");
  });
});

describe("학교 순위", () => {
  it("활동 점수는 소문 3점, 궁금해요 1점, 공유 1점", () => {
    expect(activityScore({ claims: 2, follows: 3, shares: 1 })).toBe(10);
  });

  it("부문 등수를 합해서 작은 학교가 1등", () => {
    const schools: SchoolStat[] = [
      { code: "AAAAAA", name: "가", createdBy: "x", members: [member("a1", 5), member("a2", 0)] },
      { code: "BBBBBB", name: "나", createdBy: "y", members: [member("b1", 1, 10), member("b2", 1), member("b3", 1)] },
      { code: "CCCCCC", name: "다", createdBy: null, members: [] },
    ];
    const standings = leagueStandings(schools);
    expect(standings).toHaveLength(2);
    // 나: 인원 1, 제보 2, 관심 1, 참여율 1 = 5 / 가: 인원 2, 제보 1, 관심 2, 참여율 2 = 7
    expect(standings.map((s) => [s.name, s.total, s.place])).toEqual([
      ["나", 5, 1],
      ["가", 7, 2],
    ]);
    expect(standings[1].participation).toBe(0.5);
  });

  it("아무 활동이 없으면 우승 없음", () => {
    const [s] = leagueStandings([{ code: "AAAAAA", name: "가", createdBy: null, members: [member("a", 0)] }]);
    expect(hasActivity(s)).toBe(false);
  });
});

describe("우승 칭호", () => {
  it("개설자, 1~5위(같은 점수 포함), 활동한 사람에게 준다", () => {
    const end = new Date("2026-12-31T15:00:00Z");
    const winner: SchoolStat = {
      code: "AAAAAA",
      name: "가",
      createdBy: "founder",
      members: [
        member("p1", 5),
        member("p2", 4),
        member("p3", 3),
        member("p4", 2),
        member("p5", 1),
        member("p6", 1),
        member("p7", 0, 1),
        member("idle", 0),
        member("late", 9, 0, 0, "2027-01-01T00:00:00Z"),
      ],
    };
    const awards = leagueAwards(winner, end);
    expect(awards.begins).toEqual(["founder"]);
    expect(awards.lead).toEqual(["p1", "p2", "p3", "p4", "p5", "p6"]);
    expect(awards.member).toEqual(["p1", "p2", "p3", "p4", "p5", "p6", "p7"]);
  });
});
