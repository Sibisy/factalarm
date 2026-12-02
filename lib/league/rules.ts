// 학교 대항전 규칙 (순수 함수). docs/TITLES.md "학교 대항전"

const KST_MS = 9 * 3600_000;

// 대항전은 이 시즌부터 시작한다 (그 전 달은 확정하지 않음)
export const FIRST_SEASON = "2026-12";

// 한국 시간 기준 시즌 이름 (YYYY-MM)
export function seasonOf(at: Date): string {
  return new Date(at.getTime() + KST_MS).toISOString().slice(0, 7);
}

// 시즌 시작과 끝 (끝은 다음 달 1일 0시 한국 시간, 그 시각은 포함하지 않음)
export function seasonRange(season: string): { start: Date; end: Date } {
  const [y, m] = season.split("-").map(Number);
  return {
    start: new Date(Date.UTC(y, m - 1, 1) - KST_MS),
    end: new Date(Date.UTC(y, m, 1) - KST_MS),
  };
}

export function previousSeason(season: string): string {
  const [y, m] = season.split("-").map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
}

// 학교 안 활동 점수: 소문 3점(하루 5개까지), 궁금해요 1점, 서로 다른 소문 공유 1점
export function activityScore(p: { claims: number; follows: number; shares: number }): number {
  return p.claims * 3 + p.follows + p.shares;
}

export type MemberStat = { profileId: string; joinedAt: string | null; claims: number; follows: number; shares: number };
export type SchoolStat = { code: string; name: string; createdBy: string | null; members: MemberStat[] };

export type Standing = {
  code: string;
  name: string;
  people: number;
  reports: number;
  interest: number;
  participation: number; // 0~1
  ranks: { people: number; reports: number; interest: number; participation: number };
  total: number;
  place: number;
};

// 큰 값이 1등. 같은 값은 같은 등수 (1, 2, 2, 4)
function rankBy<T>(items: T[], value: (t: T) => number): Map<T, number> {
  const sorted = [...items].sort((a, b) => value(b) - value(a));
  const ranks = new Map<T, number>();
  let rank = 0;
  let prev: number | null = null;
  sorted.forEach((item, index) => {
    const v = value(item);
    if (v !== prev) {
      rank = index + 1;
      prev = v;
    }
    ranks.set(item, rank);
  });
  return ranks;
}

// 부문 4개(인원·제보·관심·참여율) 등수를 합해서 작은 학교가 위.
// 같으면 인원 많은 학교, 제보 많은 학교, 그다음 코드 순.
export function leagueStandings(schools: SchoolStat[]): Standing[] {
  const rows = schools
    .filter((s) => s.members.length > 0)
    .map((s) => {
      const active = s.members.filter((m) => activityScore(m) > 0).length;
      return {
        code: s.code,
        name: s.name,
        people: s.members.length,
        reports: s.members.reduce((n, m) => n + m.claims, 0),
        interest: s.members.reduce((n, m) => n + m.follows, 0),
        participation: active / s.members.length,
      };
    });
  const people = rankBy(rows, (r) => r.people);
  const reports = rankBy(rows, (r) => r.reports);
  const interest = rankBy(rows, (r) => r.interest);
  const participation = rankBy(rows, (r) => r.participation);

  const ranked = rows.map((r) => {
    const ranks = {
      people: people.get(r)!,
      reports: reports.get(r)!,
      interest: interest.get(r)!,
      participation: participation.get(r)!,
    };
    return { ...r, ranks, total: ranks.people + ranks.reports + ranks.interest + ranks.participation, place: 0 };
  });
  ranked.sort((a, b) => a.total - b.total || b.people - a.people || b.reports - a.reports || a.code.localeCompare(b.code));
  ranked.forEach((r, i) => (r.place = i + 1));
  return ranked;
}

// 우승 학교가 정해지려면 최소한 활동이 있어야 한다 (아무도 안 쓴 달은 우승 없음)
export function hasActivity(standing: Standing | undefined): boolean {
  return !!standing && (standing.reports > 0 || standing.interest > 0);
}

export type Awards = { begins: string[]; lead: string[]; member: string[] };

// 우승 학교 칭호: 개설자 전설의시작, 활동량 1~5위 전설의주역(+전설의일원), 1점 이상 활동한 사람 전설의일원.
// 시즌이 끝난 뒤 들어온 사람은 받지 못한다. 5위가 같은 점수로 여러 명이면 모두 받는다.
export function leagueAwards(winner: SchoolStat, seasonEnd: Date): Awards {
  const eligible = winner.members
    .filter((m) => !m.joinedAt || new Date(m.joinedAt) < seasonEnd)
    .map((m) => ({ id: m.profileId, score: activityScore(m) }))
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score);
  const cut = eligible[4]?.score;
  const lead = eligible.filter((m, i) => i < 5 || (cut !== undefined && m.score === cut)).map((m) => m.id);
  return {
    begins: winner.createdBy ? [winner.createdBy] : [],
    lead,
    member: eligible.map((m) => m.id),
  };
}
