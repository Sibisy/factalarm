"use client";

import { useState, type FormEvent } from "react";
import type { AdminSchool } from "@/lib/admin-schools";
import { lockMessage } from "@/lib/admin-roles";
import { formatDate } from "@/lib/format";
import { LockIcon } from "./admin-lock";
import { Loading, useAdminData } from "./use-admin-data";

const SMALL_BUTTON =
  "h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-[12px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50";

const ERRORS: Record<string, string> = {
  name_taken: "같은 이름의 학교가 이미 있어요.",
  invalid_name: "학교 이름은 2~30자로 적어 주세요.",
  not_found: "이미 없는 학교예요. 새로고침해 주세요.",
};

// 학교 관리: 이름 바꾸기·테스트·숨기기는 일반 관리자 이상, 지우기는 최고 관리자만
export function AdminSchools({ canModerate, canDelete }: { canModerate: boolean; canDelete: boolean }) {
  const { state, reload } = useAdminData<AdminSchool[]>("/api/admin/schools");
  const [working, setWorking] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<{ code: string; name: string } | null>(null);
  // 지우기는 두 번 눌러야 한다 (확인 창 대신)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [showExcluded, setShowExcluded] = useState(true);

  async function send(code: string, body: unknown, done: string) {
    setWorking(code);
    setMessage(null);
    const response = await fetch(`/api/admin/schools/${code}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => null);
    const data = (await response?.json().catch(() => null)) as { error?: string; moved?: number } | null;
    if (response?.ok) {
      setMessage(typeof data?.moved === "number" ? `${done} 학생 ${data.moved}명은 학교 없음이 됐어요.` : done);
      setRenaming(null);
      setConfirmDelete(null);
    } else {
      setMessage(ERRORS[data?.error ?? ""] ?? "안 됐어요. 조금 있다가 다시 해 주세요.");
    }
    setWorking(null);
    reload();
  }

  function handleRename(event: FormEvent) {
    event.preventDefault();
    if (renaming) send(renaming.code, { name: renaming.name }, "이름을 바꿨어요.");
  }

  if (state.status !== "ready") return <Loading state={state} />;
  const schools = showExcluded ? state.data : state.data.filter((s) => !s.is_test && !s.hidden);

  const lockable = (allowed: boolean, min: "general" | "super") => ({
    disabled: !allowed,
    title: allowed ? undefined : lockMessage(min),
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] text-slate-600">
          학교 {state.data.length}곳 · 테스트로 표시하면 대항전과 통계에서 빠져요. 숨기면 새로 못 들어오고 대항전에서도 빠져요.
          이미 들어와 있던 학생은 그대로예요.
        </p>
        <label className="flex items-center gap-2 text-[13px] text-slate-600">
          <input type="checkbox" checked={showExcluded} onChange={(event) => setShowExcluded(event.target.checked)} />
          테스트·숨긴 학교도 보기
        </label>
      </div>
      {message && (
        <p role="status" className="rounded-xl bg-blue-50 px-4 py-2 text-[13px] text-blue-800">
          {message}
        </p>
      )}

      {schools.length === 0 ? (
        <p className="rounded-xl bg-white px-4 py-3 text-[14px] text-slate-600">아직 만들어진 학교가 없어요.</p>
      ) : (
        <ul className="space-y-2">
          {schools.map((school) => {
            const busy = working === school.code;
            return (
              <li
                key={school.code}
                className={`rounded-2xl border border-slate-200 px-4 py-3 ${school.hidden ? "bg-slate-50 text-slate-500" : "bg-white"}`}
              >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-mono text-[13px] font-bold tracking-widest text-slate-600">{school.code}</span>
                  {renaming?.code === school.code ? (
                    <form onSubmit={handleRename} className="flex flex-1 gap-1.5">
                      <input
                        value={renaming.name}
                        onChange={(event) => setRenaming({ code: school.code, name: event.target.value })}
                        maxLength={30}
                        autoFocus
                        className="h-8 min-w-0 flex-1 rounded-lg border border-slate-300 px-2 text-[14px]"
                      />
                      <button type="submit" disabled={busy} className={SMALL_BUTTON}>
                        저장
                      </button>
                      <button type="button" onClick={() => setRenaming(null)} className={SMALL_BUTTON}>
                        취소
                      </button>
                    </form>
                  ) : (
                    <span className="text-[15px] font-bold">{school.name}</span>
                  )}
                  {school.is_test && (
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800">테스트</span>
                  )}
                  {school.hidden && (
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[11px] font-semibold text-white">숨김</span>
                  )}
                </div>
                <p className="mt-1 text-[12px] text-slate-500">
                  {formatDate(school.created_at)} 만듦 · 만든 사람 {school.creatorName ?? "가입 안 한 사용자"} · 인원 {school.people}명
                  (가입 {school.accounts}명) · 이번 달 대항전 {school.place ? `${school.place}위` : "빠짐"}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    {...lockable(canModerate, "general")}
                    onClick={() => setRenaming({ code: school.code, name: school.name })}
                    className={SMALL_BUTTON}
                  >
                    {!canModerate && <LockIcon className="mr-1 h-3 w-3" />}
                    이름 바꾸기
                  </button>
                  <button
                    type="button"
                    {...lockable(canModerate, "general")}
                    disabled={!canModerate || busy}
                    onClick={() =>
                      send(
                        school.code,
                        { isTest: !school.is_test },
                        school.is_test ? "실제 학교로 바꿨어요. 대항전과 통계에 들어가요." : "테스트로 표시했어요. 대항전과 통계에서 빠져요.",
                      )
                    }
                    className={SMALL_BUTTON}
                  >
                    {!canModerate && <LockIcon className="mr-1 h-3 w-3" />}
                    {school.is_test ? "실제로" : "테스트"}
                  </button>
                  <button
                    type="button"
                    {...lockable(canModerate, "general")}
                    disabled={!canModerate || busy}
                    onClick={() =>
                      send(
                        school.code,
                        { hidden: !school.hidden },
                        school.hidden ? "다시 보이게 했어요. 코드로 들어올 수 있어요." : "숨겼어요. 새로 못 들어오고 대항전에서 빠져요.",
                      )
                    }
                    className={SMALL_BUTTON}
                  >
                    {!canModerate && <LockIcon className="mr-1 h-3 w-3" />}
                    {school.hidden ? "보이기" : "숨기기"}
                  </button>
                  {confirmDelete === school.code ? (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => send(school.code, { delete: true }, "학교를 지웠어요.")}
                        className="h-8 rounded-lg bg-red-600 px-2.5 text-[12px] font-semibold text-white disabled:opacity-50"
                      >
                        정말 지우기 (학생 {school.people}명 학교 없음)
                      </button>
                      <button type="button" onClick={() => setConfirmDelete(null)} className={SMALL_BUTTON}>
                        취소
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      {...lockable(canDelete, "super")}
                      disabled={!canDelete || busy}
                      onClick={() => setConfirmDelete(school.code)}
                      className={`${SMALL_BUTTON} text-red-600`}
                    >
                      {!canDelete && <LockIcon className="mr-1 h-3 w-3" />}
                      지우기
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
