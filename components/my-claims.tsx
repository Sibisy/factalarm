"use client";

import { useEffect, useState } from "react";
import { listMyClaims, type Claim } from "@/lib/claims";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { ClaimCard } from "./claim-card";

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
  if (state.status === "loading") return <Notice>불러오는 중이에요…</Notice>;
  if (state.status === "error") {
    return <Notice>불러오지 못했어요. 잠시 후 다시 열어 주세요.</Notice>;
  }
  if (state.claims.length === 0) {
    return (
      <div className="rounded-2xl bg-slate-100 px-4 py-10 text-center">
        <p className="font-semibold">아직 체크한 게시물이 없어요</p>
        <p className="mt-1 text-sm text-slate-600">의심 가는 게시물의 링크를 등록해 보세요.</p>
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {state.claims.map((claim) => (
        <li key={claim.id}>
          <ClaimCard
            id={claim.id}
            text={claim.text}
            stage={claim.stage}
            createdAt={claim.created_at}
          />
        </li>
      ))}
    </ul>
  );
}

function Notice({ children }: { children: string }) {
  return <p className="rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-700">{children}</p>;
}
