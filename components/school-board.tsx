"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ensureProfile } from "@/lib/auth";
import { listSchoolBoard, type BoardRow } from "@/lib/community";
import { formatDate } from "@/lib/format";
import { StageBadge } from "./stage-badge";

const RECENT_LIMIT = 5;

type State =
  | { status: "loading" }
  | { status: "no_school" }
  | { status: "ready"; rows: BoardRow[] }
  | { status: "error" };

export function SchoolBoard() {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    ensureProfile()
      .then(async (profile) => {
        if (!profile.school_code) return setState({ status: "no_school" });
        setState({ status: "ready", rows: await listSchoolBoard() });
      })
      .catch((error) => {
        console.error("게시판 불러오기 실패", error);
        setState({ status: "error" });
      });
  }, []);

  if (state.status === "loading") return <Notice>불러오는 중이에요…</Notice>;
  if (state.status === "error") return <Notice>불러오지 못했어요. 잠시 후 다시 열어 주세요.</Notice>;
  if (state.status === "no_school") {
    return (
      <div className="rounded-2xl bg-slate-100 px-4 py-8 text-center">
        <p className="font-semibold">학교 코드를 넣으면 게시판을 볼 수 있어요</p>
        <Link href="/settings" className="mt-2 inline-block font-semibold text-blue-600 underline">
          설정으로 가기
        </Link>
      </div>
    );
  }
  if (state.rows.length === 0) return <Notice>아직 우리 학교에서 체크한 게시물이 없어요.</Notice>;

  const recent = state.rows
    .filter(({ stage_changed_at }) => stage_changed_at !== null)
    .toSorted((a, b) => (b.stage_changed_at ?? "").localeCompare(a.stage_changed_at ?? ""))
    .slice(0, RECENT_LIMIT);

  return (
    <div className="space-y-6">
      <BoardSection title="많이 궁금해한 게시물" rows={state.rows} />
      {recent.length > 0 && <BoardSection title="최근 단계가 바뀐 게시물" rows={recent} showDate />}
    </div>
  );
}

function BoardSection({
  title,
  rows,
  showDate = false,
}: {
  title: string;
  rows: BoardRow[];
  showDate?: boolean;
}) {
  return (
    <section>
      <h2 className="text-lg font-bold">{title}</h2>
      <ul className="mt-3 space-y-3">
        {rows.map((row) => (
          <li key={row.claim_id}>
            <Link
              href={`/claims/${row.claim_id}`}
              className="block rounded-2xl border border-slate-200 px-4 py-4"
            >
              <p className="font-semibold">{row.claim_text}</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <StageBadge stage={row.stage} />
                <span className="text-sm text-slate-500">
                  {showDate && row.stage_changed_at
                    ? formatDate(row.stage_changed_at)
                    : `우리 학교 ${row.followers}명`}
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Notice({ children }: { children: string }) {
  return <p className="rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-700">{children}</p>;
}
