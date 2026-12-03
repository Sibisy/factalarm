"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ensureProfile } from "@/lib/auth";
import { listSchoolTopWeek, type TopRow } from "@/lib/community";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { PrivateText } from "./privacy/private-text";
import { StageBadge } from "./stage-badge";

// 홈: 우리 학교에서 이번 주에 많이 궁금해한 소문 3개. 학교가 없으면 한 줄 안내만.
const LIMIT = 3;

type State = { status: "loading" } | { status: "no_school" } | { status: "ready"; rows: TopRow[] } | { status: "error" };

export function HomeSchool() {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    ensureProfile()
      .then(async (profile) => {
        if (!profile.school_code) return setState({ status: "no_school" });
        setState({ status: "ready", rows: (await listSchoolTopWeek()).slice(0, LIMIT) });
      })
      .catch((error) => {
        console.error("홈 학교 소문 불러오기 실패", error);
        setState({ status: "error" });
      });
  }, []);

  if (state.status === "loading" || state.status === "error") return null;

  if (state.status === "no_school") {
    return (
      <Link href="/school" className="flex items-center justify-between gap-3 rounded-2xl bg-slate-100 px-4 py-4 active:bg-slate-200">
        <span>
          <span className="block text-[15px] font-semibold">우리 학교 친구들은 뭘 궁금해할까?</span>
          <span className="block text-[13px] text-slate-600">학교 코드를 넣으면 여기에 떠요</span>
        </span>
        <span aria-hidden className="text-[20px] text-slate-400">
          ›
        </span>
      </Link>
    );
  }

  return (
    <section className="space-y-2">
      <div className="flex items-baseline justify-between">
        <h2 className="text-xl font-bold">우리 학교 이번 주</h2>
        <Link href="/school" className="text-[13px] font-semibold text-slate-600">
          더 보기
        </Link>
      </div>
      {state.rows.length === 0 ? (
        <p className="py-2 text-[14px] text-slate-600">이번 주에는 아직 새로 궁금해한 소문이 없어요.</p>
      ) : (
        <ol className="divide-y divide-slate-100">
          {state.rows.map((row, index) => (
            <li key={row.claim_id}>
              <Link href={`/claims/${row.claim_id}`} className="flex items-center gap-3 py-3.5 active:opacity-70">
                <span className="w-5 shrink-0 text-center text-[18px] font-black text-slate-900 tabular-nums">{index + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold">
                    <PrivateText>{row.claim_text}</PrivateText>
                  </span>
                  <span className="mt-1 flex items-center gap-2">
                    <StageBadge stage={row.stage} />
                    <span className="text-[13px] text-slate-600">이번 주 {row.new_followers}명 궁금해함</span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
