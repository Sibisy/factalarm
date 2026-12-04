"use client";

import { useEffect, useState } from "react";
import { ensureProfile } from "@/lib/auth";
import {
  listSchoolBoard,
  listSchoolTopWeek,
  type BoardRow,
  type TopRow,
} from "@/lib/community";
import { formatDate } from "@/lib/format";
import { SchoolSection } from "./school-section";
import { ClaimCard } from "./claim-card";
import { SectionStack } from "./section-stack";
import { SkeletonList } from "./skeleton";

const RECENT_LIMIT = 5;

type State =
  | { status: "loading" }
  | { status: "no_school" }
  | { status: "ready"; rows: BoardRow[]; top: TopRow[] }
  | { status: "error" };

export function SchoolBoard() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [version, setVersion] = useState(0);
  const reload = () => setVersion((current) => current + 1);

  useEffect(() => {
    ensureProfile()
      .then(async (profile) => {
        if (!profile.school_code) return setState({ status: "no_school" });
        const [rows, top] = await Promise.all([
          listSchoolBoard(),
          listSchoolTopWeek(),
        ]);
        setState({ status: "ready", rows, top });
      })
      .catch((error) => {
        console.error("게시판 불러오기 실패", error);
        setState({ status: "error" });
      });
  }, [version]);

  if (state.status === "loading") return <SkeletonList rows={3} />;
  if (state.status === "error")
    return <Notice>불러오지 못했어요. 조금 있다가 다시 열어 주세요.</Notice>;
  if (state.status === "no_school") return <SchoolSection onChanged={reload} />;
  if (state.rows.length === 0 && state.top.length === 0) {
    return (
      <div className="space-y-6">
        <SchoolSection onChanged={reload} />
        <Notice>
          아직 우리 학교에서 궁금해한 소문이 없어요. 친구를 초대하면 여기에
          모여요.
        </Notice>
      </div>
    );
  }

  const recent = state.rows
    .filter(({ stage_changed_at }) => stage_changed_at !== null)
    .toSorted((a, b) =>
      (b.stage_changed_at ?? "").localeCompare(a.stage_changed_at ?? ""),
    )
    .slice(0, RECENT_LIMIT);

  return (
    // 넓은 화면: 왼쪽 큰 칸은 게시물 목록, 오른쪽 칸은 학교 카드와 TOP 5. 폰에서는 학교 카드부터 차례로.
    <SectionStack className="@5xl:grid @5xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] @5xl:items-start">
      <div className="panel-group @5xl:col-start-2 @5xl:row-start-1">
        <div>
          <SchoolSection onChanged={reload} />
        </div>
        <WeeklyTop rows={state.top} />
      </div>
      <div className="panel-group @5xl:col-start-1 @5xl:row-start-1">
        <BoardSection title="많이 궁금해한 게시물" rows={state.rows} />
        {recent.length > 0 && (
          <BoardSection title="최근 단계가 바뀐 게시물" rows={recent} showDate />
        )}
      </div>
    </SectionStack>
  );
}

// 이번 주 TOP 5: 지난 7일 동안 우리 학교에서 새로 궁금해한 사람 수로 순위
function WeeklyTop({ rows }: { rows: TopRow[] }) {
  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between">
        <h2 className="type-h2">이번 주 TOP 5</h2>
        <span className="text-[12px] text-slate-500">
          최근 7일 새로 궁금해한 사람
        </span>
      </div>
      {rows.length === 0 ? (
        <p className="text-[14px] text-slate-600">
          이번 주에는 아직 새로 궁금해한 소문이 없어요.
        </p>
      ) : (
        <ol className="divide-y divide-slate-100">
          {rows.map((row, index) => (
            <li key={row.claim_id}>
              <ClaimCard
                id={row.claim_id}
                text={row.claim_text}
                stage={row.stage}
                rank={index + 1}
                trailing={
                  <span className="shrink-0 text-[14px] font-bold text-blue-700">
                    +{row.new_followers}명
                  </span>
                }
              />
            </li>
          ))}
        </ol>
      )}
    </section>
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
    <section className="space-y-3">
      <h2 className="type-h2">{title}</h2>
      <ul className="divide-y divide-slate-100">
        {rows.map((row) => (
          <li key={row.claim_id}>
            <ClaimCard
              id={row.claim_id}
              text={row.claim_text}
              stage={row.stage}
              meta={
                showDate && row.stage_changed_at
                  ? formatDate(row.stage_changed_at)
                  : `우리 학교 ${row.followers}명`
              }
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Notice({ children }: { children: string }) {
  return (
    <p className="rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-700">
      {children}
    </p>
  );
}
