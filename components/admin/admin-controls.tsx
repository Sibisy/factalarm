"use client";

import { useState } from "react";
import type { BlockedUser, Controls } from "@/lib/admin-controls";
import { lockMessage } from "@/lib/admin-roles";
import { formatDate } from "@/lib/format";
import { LockIcon } from "./admin-lock";
import { adminPost, Loading, useAdminData } from "./use-admin-data";

const PAUSE_LABELS: [keyof Controls["pauses"], string, string][] = [
  ["claims", "새 소문 등록", "학생이 새 게시물을 등록하지 못해요. 이미 있는 소문은 그대로 따라가요."],
  ["disputes", "이의 제기", "이 판단이 이상해요를 보내지 못해요."],
  ["evidence", "근거 기사 내기", "학생이 기사 링크를 내지 못해요."],
  ["schools", "학교 만들기", "새 학교 코드를 만들지 못해요. 이미 있는 학교에 들어가는 건 돼요."],
  ["signup", "회원가입", "새로 가입하지 못해요. 로그인과 가입 없이 쓰기는 돼요."],
];

const LIMIT_LABELS: [keyof Controls["limits"], string][] = [
  ["claims", "소문 등록"],
  ["disputes", "이의 제기"],
  ["evidence", "근거 기사"],
];

const CARD = "rounded-2xl border border-slate-200 bg-white p-4";

// 관리자 통제: 긴급 스위치·하루 제한·시연 패널은 최고 관리자만 바꾼다. 차단 해제는 일반 관리자 이상.
export function AdminControls({ isSuper, canModerate }: { isSuper: boolean; canModerate: boolean }) {
  const { state, reload } = useAdminData<{ controls: Controls; blocked: BlockedUser[] }>("/api/admin/controls");
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [limits, setLimits] = useState<Partial<Controls["limits"]>>({});

  async function save(update: Record<string, unknown>, done: string) {
    setWorking(true);
    setMessage(null);
    const ok = await adminPost("/api/admin/controls", update).catch(() => false);
    setMessage(ok ? done : "안 됐어요. 조금 있다가 다시 해 주세요.");
    setWorking(false);
    if (ok) setLimits({});
    reload();
  }

  async function unblock(profileId: string) {
    setWorking(true);
    const ok = await adminPost("/api/admin/users/block", { target: { profileId }, blocked: false }).catch(() => false);
    setMessage(ok ? "차단을 풀었어요." : "안 됐어요. 조금 있다가 다시 해 주세요.");
    setWorking(false);
    reload();
  }

  if (state.status !== "ready") return <Loading state={state} />;
  const { controls, blocked } = state.data;
  const lock = isSuper ? null : <LockIcon className="mr-1 h-3 w-3" />;
  const pausedCount = Object.values(controls.pauses).filter(Boolean).length;

  return (
    <div className="space-y-4">
      {message && (
        <p role="status" className="rounded-xl bg-blue-50 px-4 py-2 text-[13px] text-blue-800">
          {message}
        </p>
      )}

      <section className={CARD}>
        <div className="flex items-center justify-between">
          <h3 className="font-bold">긴급 스위치</h3>
          <span className={`text-[12px] font-semibold ${pausedCount ? "text-red-600" : "text-slate-500"}`}>
            {pausedCount ? `${pausedCount}개 멈춤` : "모두 켜짐"}
          </span>
        </div>
        <p className="mt-1 text-[13px] text-slate-500">문제가 생겼을 때 잠깐 멈춰요. 학생에게는 관리자가 잠시 멈췄다고 보여요.</p>
        <ul className="mt-3 divide-y divide-slate-100">
          {PAUSE_LABELS.map(([key, label, help]) => {
            const paused = controls.pauses[key];
            return (
              <li key={key} className="flex items-center justify-between gap-3 py-2.5">
                <div>
                  <p className="text-[14px] font-semibold">
                    {label} {paused && <span className="ml-1 rounded bg-red-100 px-1.5 py-0.5 text-[11px] text-red-700">멈춤</span>}
                  </p>
                  <p className="text-[12px] text-slate-500">{help}</p>
                </div>
                <button
                  type="button"
                  disabled={!isSuper || working}
                  title={isSuper ? undefined : lockMessage("super")}
                  onClick={() => save({ pauses: { [key]: !paused } }, paused ? `${label}을(를) 다시 켰어요.` : `${label}을(를) 멈췄어요.`)}
                  className={`h-9 shrink-0 rounded-lg px-3 text-[13px] font-semibold disabled:opacity-50 ${
                    paused ? "bg-blue-600 text-white" : "border border-red-200 bg-white text-red-600"
                  }`}
                >
                  {lock}
                  {paused ? "다시 켜기" : "멈추기"}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section className={CARD}>
        <h3 className="font-bold">한 사람이 하루에 올릴 수 있는 수</h3>
        <p className="mt-1 text-[13px] text-slate-500">최근 24시간 기준이에요. 넘으면 내일 다시 하라고 보여요. 학교 만들기는 하루 3개로 정해져 있어요.</p>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          {LIMIT_LABELS.map(([key, label]) => (
            <label key={key} className="block text-[13px]">
              <span className="text-slate-600">{label}</span>
              <input
                type="number"
                min={1}
                max={100}
                disabled={!isSuper}
                value={limits[key] ?? controls.limits[key]}
                onChange={(event) => setLimits({ ...limits, [key]: Number(event.target.value) })}
                className="mt-1 block h-9 w-20 rounded-lg border border-slate-300 px-2 text-[14px] disabled:bg-slate-50"
              />
            </label>
          ))}
          <button
            type="button"
            disabled={!isSuper || working || Object.keys(limits).length === 0}
            title={isSuper ? undefined : lockMessage("super")}
            onClick={() => save({ limits }, "하루 제한을 바꿨어요.")}
            className="h-9 rounded-lg bg-slate-900 px-4 text-[13px] font-semibold text-white disabled:opacity-40"
          >
            {lock}
            저장
          </button>
        </div>
      </section>

      <section className={CARD}>
        <h3 className="font-bold">시연 패널 (+1일, +7일)</h3>
        <p className="mt-1 text-[13px] text-slate-500">
          누르면 그 소문을 따라가는 모든 사람의 시간이 넘어가요. 관리자만으로 두면 관리자 화면(/admin)에 로그인한 브라우저에서만
          보여요. 앱에서 로그인한 것만으로는 안 보여요. 발표할 폰이 관리자 화면에 로그인돼 있지 않으면 모두로 바꿔 주세요.
        </p>
        <div className="mt-3 flex gap-2">
          {(["admins", "everyone"] as const).map((value) => (
            <button
              key={value}
              type="button"
              disabled={!isSuper || working || controls.demoPanel === value}
              title={isSuper ? undefined : lockMessage("super")}
              onClick={() => save({ demoPanel: value }, value === "admins" ? "시연 패널을 관리자만 보게 했어요." : "시연 패널을 모두에게 보이게 했어요.")}
              className={`h-9 rounded-lg px-3 text-[13px] font-semibold disabled:cursor-default ${
                controls.demoPanel === value ? "bg-blue-600 text-white" : "border border-slate-200 bg-white text-slate-700 disabled:opacity-50"
              }`}
            >
              {controls.demoPanel !== value && lock}
              {value === "admins" ? "관리자만" : "모두"}
            </button>
          ))}
        </div>
      </section>

      <section className={CARD}>
        <h3 className="font-bold">차단한 사용자 {blocked.length}명</h3>
        <p className="mt-1 text-[13px] text-slate-500">
          차단은 소문 관리·이의 제기·회원 화면에서 해요. 차단되면 소문·이의 제기·근거 기사·학교 만들기·닉네임 바꾸기가 막혀요. 읽기는 돼요.
        </p>
        {blocked.length === 0 ? (
          <p className="mt-3 text-[13px] text-slate-500">차단한 사용자가 없어요.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {blocked.map((user) => (
              <li key={user.profileId} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-semibold">
                    {user.username ?? "가입 안 한 사용자"}
                    {user.nickname && <span className="ml-1 font-normal text-slate-500">({user.nickname})</span>}
                  </p>
                  <p className="text-[12px] text-slate-500">
                    {formatDate(user.blockedAt)} 차단 · 올린 소문 {user.claims}개{user.reason ? ` · ${user.reason}` : ""} ·{" "}
                    <span className="font-mono">{user.profileId.slice(0, 8)}</span>
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!canModerate || working}
                  title={canModerate ? undefined : lockMessage("general")}
                  onClick={() => unblock(user.profileId)}
                  className="h-8 shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 text-[12px] font-semibold text-slate-700 disabled:opacity-50"
                >
                  {!canModerate && <LockIcon className="mr-1 h-3 w-3" />}
                  차단 풀기
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
