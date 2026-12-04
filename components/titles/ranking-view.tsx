"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { z } from "zod";
import { ensureProfile } from "@/lib/auth";
import { setProfilePublic, TITLES_CHANGED } from "@/lib/titles/client";
import { TitleBadge } from "./title-badge";
import { LeagueLink } from "./league-link";
import { SecretLine } from "./secret-line";

const rowSchema = z.object({
  rank: z.number(),
  name: z.string(),
  title: z
    .object({
      id: z.string(),
      name: z.string(),
      tier: z.enum([
        "bronze",
        "silver",
        "gold",
        "platinum",
        "diamond",
        "special",
        "admin",
      ]),
      condition: z.string(),
    })
    .nullable(),
  count: z.number(),
  isMe: z.boolean(),
});
const rankingSchema = z.object({
  scope: z.enum(["all", "school"]),
  rows: z.array(rowSchema),
  me: z.object({
    public: z.boolean(),
    rank: z.number().nullable(),
    count: z.number(),
    inSchool: z.boolean(),
  }),
});
type Ranking = z.infer<typeof rankingSchema>;
type Scope = "all" | "school";

async function fetchRanking(scope: Scope): Promise<Ranking> {
  await ensureProfile();
  const response = await fetch(`/api/ranking?scope=${scope}`, {
    cache: "no-store",
  });
  if (!response.ok) throw new Error(String(response.status));
  return rankingSchema.parse(await response.json());
}

const MEDAL: Record<number, string> = {
  1: "bg-gradient-to-b from-amber-300 to-amber-500 text-white",
  2: "bg-gradient-to-b from-slate-300 to-slate-500 text-white",
  3: "bg-gradient-to-b from-orange-300 to-orange-500 text-white",
};

// 랭킹: 전체 / 우리 학교. 프로필을 공개한 사람만, 올린 소문 수로 줄 세운다.
export function RankingView() {
  const [scope, setScope] = useState<Scope>("all");
  const [data, setData] = useState<Partial<Record<Scope, Ranking>>>({});
  const [error, setError] = useState(false);
  const [working, setWorking] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let alive = true;
    fetchRanking(scope)
      .then((r) => {
        if (!alive) return;
        setData((cur) => ({ ...cur, [scope]: r }));
        setError(false);
      })
      .catch((e) => {
        console.error("랭킹 불러오기 실패", e);
        if (alive) setError(true);
      });
    return () => {
      alive = false;
    };
  }, [scope, version]);

  useEffect(() => {
    const reload = () => setVersion((v) => v + 1);
    window.addEventListener(TITLES_CHANGED, reload);
    return () => window.removeEventListener(TITLES_CHANGED, reload);
  }, []);

  async function goPublic() {
    setWorking(true);
    try {
      await setProfilePublic(true);
      setData({});
      setVersion((v) => v + 1);
    } catch (e) {
      console.error("프로필 공개 실패", e);
    } finally {
      setWorking(false);
    }
  }

  const ranking = data[scope];

  return (
    // 폰: order 순서대로 한 줄. 넓은 화면(lg): 왼쪽은 탭·순위, 오른쪽은 내 등수·대항전 (docs/DESIGN.md "넓은 화면")
    <div className="flex flex-col gap-4 @5xl:grid @5xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] @5xl:items-start @5xl:gap-x-10">
      <div className="@5xl:col-span-2">
        <h1 className="type-h1">랭킹</h1>
        <p className="mt-1 text-[13px] text-slate-500">
          소문을 많이 올린 순서예요. 하루 5개까지만 세고, 어떤 소문을 올렸는지는
          아무에게도 안 보여요.
        </p>
      </div>

      <div className="contents @5xl:flex @5xl:flex-col @5xl:gap-4">
        <div className="order-1 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
          {(
            [
              ["all", "전체"],
              ["school", "우리 학교"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setScope(value)}
              className={`rounded-lg py-2 text-[14px] font-semibold ${
                scope === value
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {error && !ranking && (
          <p className="order-2 rounded-2xl bg-slate-50 p-4 text-slate-600">
            불러오지 못했어요. 조금 있다가 다시 열어 주세요.
          </p>
        )}
        {!error && !ranking && (
          <div className="order-2 space-y-2">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-14 animate-pulse rounded-xl bg-slate-100"
              />
            ))}
          </div>
        )}

        {ranking && (
          <div className="order-4">
            {scope === "school" && !ranking.me.inSchool ? (
              <div className="rounded-2xl bg-slate-50 px-4 py-6 text-center">
                <p className="text-[15px] font-semibold text-slate-700">
                  아직 학교에 안 들어갔어요
                </p>
                <Link
                  href="/app/school"
                  className="mt-3 inline-block rounded-xl bg-blue-600 px-4 py-2.5 text-[14px] font-bold text-white"
                >
                  학교 들어가기
                </Link>
              </div>
            ) : ranking.rows.length === 0 ? (
              <p className="rounded-2xl bg-slate-50 px-4 py-8 text-center text-[14px] text-slate-500">
                아직 랭킹에 오른 사람이 없어요. 첫 번째가 되어 보세요.
              </p>
            ) : (
              <ol className="space-y-1.5">
                {ranking.rows.map((row, i) => (
                  <li
                    key={`${row.rank}-${i}`}
                    className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${
                      row.isMe
                        ? "border-blue-200 bg-blue-50/60"
                        : "border-slate-100 bg-white"
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[14px] font-bold tabular-nums ${
                        MEDAL[row.rank] ?? "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {row.rank}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate text-[15px] font-bold text-slate-900">
                          {row.name}
                        </span>
                        {row.isMe && (
                          <span className="shrink-0 rounded bg-blue-600 px-1.5 text-[10px] font-bold text-white">
                            나
                          </span>
                        )}
                      </span>
                      {row.title && (
                        <span className="mt-0.5 flex">
                          <TitleBadge title={row.title} />
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block text-[16px] font-bold text-slate-900 tabular-nums">
                        {row.count}
                      </span>
                      <span className="block text-[11px] text-slate-400">
                        소문
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
      </div>

      <div className="contents @5xl:flex @5xl:flex-col @5xl:gap-4">
        {ranking && (
          <div className="order-3">
            <MyStatus
              ranking={ranking}
              working={working}
              onGoPublic={goPublic}
            />
          </div>
        )}
        <div className="order-5">
          <LeagueLink />
        </div>
        <div className="order-6">
          <SecretLine id="champion" text="그리고 정상에 섰다" />
        </div>
      </div>
    </div>
  );
}

function MyStatus({
  ranking,
  working,
  onGoPublic,
}: {
  ranking: Ranking;
  working: boolean;
  onGoPublic: () => void;
}) {
  if (!ranking.me.public) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-slate-900 px-4 py-3.5 text-white">
        <p className="text-[13px] leading-5 text-slate-300">
          프로필이 숨겨져 있어서 나는 랭킹에 안 나와요.
          <br />
          켜면 닉네임과 대표 칭호만 보여요.
        </p>
        <button
          type="button"
          disabled={working}
          onClick={onGoPublic}
          className="shrink-0 rounded-lg bg-white px-3 py-2 text-[13px] font-bold text-slate-900 disabled:opacity-50"
        >
          공개하기
        </button>
      </div>
    );
  }
  return (
    <div className="flex items-center justify-between rounded-2xl bg-slate-900 px-4 py-3.5 text-white">
      <span className="text-[13px] text-slate-400">
        {ranking.scope === "school"
          ? "우리 학교에서 내 등수"
          : "전체에서 내 등수"}
      </span>
      <span className="text-[15px] font-bold">
        {ranking.me.rank ? `${ranking.me.rank}위` : "아직 없음"}
        <span className="ml-2 text-[13px] font-normal text-slate-400">
          소문 {ranking.me.count}개
        </span>
      </span>
    </div>
  );
}
