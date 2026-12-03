"use client";

import { useEffect, useState } from "react";
import { listMyClaims, type Claim } from "@/lib/claims";
import { getRefutedPercent } from "@/lib/stats";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { ClaimCard } from "./claim-card";
import { SkeletonList } from "./skeleton";

type State =
  | { status: "loading" }
  | { status: "ready"; claims: Claim[] }
  | { status: "error" };

export function MyClaims() {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    listMyClaims()
      .then((claims) => setState({ status: "ready", claims }))
      .catch((error) => {
        console.error("내 기록 불러오기 실패", error);
        setState({ status: "error" });
      });
  }, []);

  if (!isSupabaseConfigured) {
    return <Notice>Supabase 키가 아직 설정되지 않았어요.</Notice>;
  }
  if (state.status === "loading") return <SkeletonList />;
  if (state.status === "error") {
    return <Notice>불러오지 못했어요. 조금 있다가 다시 열어 주세요.</Notice>;
  }
  if (state.claims.length === 0) {
    return (
      <div className="rounded-2xl bg-slate-100 px-4 py-10 text-center">
        <p className="font-semibold">아직 등록한 소문이 없어요</p>
        <p className="mt-1 text-sm text-slate-600">수상한 게시물 링크를 넣으면 여기 쌓여요.</p>
      </div>
    );
  }

  const refutedPercent = getRefutedPercent(state.claims.map(({ stage }) => stage));

  return (
    <div className="space-y-3">
      {/* 정보는 상자 없이 숫자만 크게 (행동을 부르는 상자와 구분) */}
      {refutedPercent !== null && (
        <p className="flex items-baseline gap-2">
          <span className="text-[28px] leading-none font-extrabold text-slate-900 tabular-nums">{refutedPercent}%</span>
          <span className="text-[13px] text-slate-600">내가 의심한 게시물 중 반박된 비율</span>
        </p>
      )}
      <ul className="divide-y divide-slate-100">
        {state.claims.map((claim) => (
          <li key={claim.id}>
            <ClaimCard
              id={claim.id}
              text={claim.text}
              stage={claim.stage}
              updatedAt={claim.last_checked_at ?? claim.created_at}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Notice({ children }: { children: string }) {
  return <p className="rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-700">{children}</p>;
}
