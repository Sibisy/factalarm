"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { z } from "zod";
import { ensureProfile } from "@/lib/auth";
import { TitleEmblem } from "./titles/title-badge";

const standingSchema = z.object({
  code: z.string(),
  name: z.string(),
  people: z.number(),
  reports: z.number(),
  interest: z.number(),
  participation: z.number(),
  ranks: z.object({ people: z.number(), reports: z.number(), interest: z.number(), participation: z.number() }),
  total: z.number(),
  place: z.number(),
});
const leagueSchema = z.object({
  season: z.string(),
  endsAt: z.string(),
  standings: z.array(standingSchema),
  mySchool: z.string().nullable(),
  last: z.object({ season: z.string(), winnerName: z.string().nullable(), winnerCode: z.string().nullable() }).nullable(),
});
type League = z.infer<typeof leagueSchema>;
type Standing = z.infer<typeof standingSchema>;

async function fetchLeague(): Promise<League> {
  await ensureProfile();
  const response = await fetch("/api/league", { cache: "no-store" });
  if (!response.ok) throw new Error(String(response.status));
  return leagueSchema.parse(await response.json());
}

const MEDAL: Record<number, string> = {
  1: "bg-gradient-to-b from-amber-300 to-amber-500 text-white",
  2: "bg-gradient-to-b from-slate-300 to-slate-500 text-white",
  3: "bg-gradient-to-b from-orange-300 to-orange-500 text-white",
};

function monthLabel(season: string): string {
  return `${Number(season.slice(5, 7))}월`;
}

function daysLeft(endsAt: string): number {
  return Math.max(0, Math.ceil((new Date(endsAt).getTime() - Date.now()) / 86_400_000));
}

// 학교 대항전: 이번 시즌 학교 순위
export function LeagueView() {
  const [league, setLeague] = useState<League | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetchLeague()
      .then(setLeague)
      .catch((e) => {
        console.error("학교 대항전 불러오기 실패", e);
        setError(true);
      });
  }, []);

  if (error) return <p className="rounded-2xl bg-slate-50 p-4 text-slate-600">불러오지 못했어요. 조금 있다가 다시 열어 주세요.</p>;
  if (!league) {
    return (
      <div className="space-y-3">
        <div className="h-32 animate-pulse rounded-2xl bg-slate-100" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-xl bg-slate-100" />
        ))}
      </div>
    );
  }

  const mine = league.standings.find((s) => s.code === league.mySchool);
  const days = daysLeft(league.endsAt);

  return (
    <div className="space-y-4">
      <section className="overflow-hidden rounded-2xl bg-slate-900 p-4 text-white">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[12px] font-semibold tracking-wider text-amber-300">SCHOOL LEAGUE</p>
            <h1 className="mt-0.5 text-[22px] font-bold">{monthLabel(league.season)} 학교 대항전</h1>
          </div>
          <span className="shrink-0 rounded-lg bg-white/10 px-2.5 py-1 text-[13px] font-semibold">
            {days > 0 ? `${days}일 남음` : "오늘 끝나요"}
          </span>
        </div>
        <p className="mt-2 text-[13px] leading-5 text-slate-400">
          인원, 제보, 관심, 참여율 4부문 등수를 더해서 합이 가장 작은 학교가 우승해요. 우승 학교는 전설 칭호를 받아요.
        </p>
        <div className="mt-3 flex items-center gap-2 text-[12px] text-slate-300">
          <TitleEmblem tier="diamond" size={18} />
          <span>개설자 전설의시작</span>
          <span className="text-slate-600">·</span>
          <TitleEmblem tier="platinum" size={18} />
          <span>1~5위 전설의주역</span>
          <span className="text-slate-600">·</span>
          <TitleEmblem tier="gold" size={18} />
          <span>전설의일원</span>
        </div>
        {league.last && (
          <p className="mt-3 rounded-xl bg-white/5 px-3 py-2 text-[13px] text-slate-300">
            지난 {monthLabel(league.last.season)} 우승{" "}
            <span className="font-bold text-amber-300">{league.last.winnerName ?? "없음"}</span>
          </p>
        )}
      </section>

      {league.mySchool ? (
        mine ? (
          <MySchool standing={mine} />
        ) : (
          <p className="rounded-2xl bg-slate-50 px-4 py-4 text-[14px] text-slate-600">
            우리 학교는 아직 순위에 없어요. 회원가입한 친구가 학교에 들어오면 순위에 올라가요.
          </p>
        )
      ) : (
        <div className="rounded-2xl bg-slate-50 px-4 py-5 text-center">
          <p className="text-[15px] font-semibold text-slate-700">학교에 들어가면 같이 겨룰 수 있어요</p>
          <Link href="/school" className="mt-3 inline-block rounded-xl bg-blue-600 px-4 py-2.5 text-[14px] font-bold text-white">
            학교 들어가기
          </Link>
        </div>
      )}

      {league.standings.length === 0 ? (
        <p className="rounded-2xl bg-slate-50 px-4 py-8 text-center text-[14px] text-slate-500">아직 겨루는 학교가 없어요.</p>
      ) : (
        <ol className="space-y-1.5">
          {league.standings.map((s) => (
            <li
              key={s.code}
              className={`rounded-xl border px-3 py-2.5 ${
                s.code === league.mySchool ? "border-blue-200 bg-blue-50/60" : "border-slate-100 bg-white"
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[14px] font-bold tabular-nums ${
                    MEDAL[s.place] ?? "bg-slate-100 text-slate-500"
                  }`}
                >
                  {s.place}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate text-[15px] font-bold text-slate-900">{s.name}</span>
                    {s.code === league.mySchool && (
                      <span className="shrink-0 rounded bg-blue-600 px-1.5 text-[10px] font-bold text-white">우리 학교</span>
                    )}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-[16px] font-bold text-slate-900 tabular-nums">{s.total}</span>
                  <span className="block text-[11px] text-slate-400">등수 합</span>
                </span>
              </div>
              <div className="mt-2 grid grid-cols-4 gap-1 text-center">
                <Stat label="인원" value={`${s.people}명`} rank={s.ranks.people} />
                <Stat label="제보" value={`${s.reports}`} rank={s.ranks.reports} />
                <Stat label="관심" value={`${s.interest}`} rank={s.ranks.interest} />
                <Stat label="참여율" value={`${Math.round(s.participation * 100)}%`} rank={s.ranks.participation} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function Stat({ label, value, rank }: { label: string; value: string; rank: number }) {
  return (
    <span className="rounded-lg bg-slate-50 px-1 py-1">
      <span className="block text-[10px] text-slate-400">{label}</span>
      <span className="block text-[13px] font-semibold text-slate-800 tabular-nums">{value}</span>
      <span className="block text-[10px] text-slate-400">{rank}위</span>
    </span>
  );
}

function MySchool({ standing }: { standing: Standing }) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-blue-600 px-4 py-3.5 text-white">
      <span className="min-w-0">
        <span className="block text-[12px] text-blue-100">우리 학교</span>
        <span className="block truncate text-[17px] font-bold">{standing.name}</span>
      </span>
      <span className="shrink-0 text-right">
        <span className="block text-[22px] font-bold">{standing.place}위</span>
        <span className="block text-[12px] text-blue-100">등수 합 {standing.total}</span>
      </span>
    </div>
  );
}
