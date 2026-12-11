"use client";

import { useState } from "react";
import { adminPost, Loading, useAdminData } from "./use-admin-data";
import { Panel } from "./admin-stats";

const MAX = 200;

export function AdminNotice() {
  const { state, reload } = useAdminData<{ notice: string }>("/api/admin/settings");
  if (state.status !== "ready") return <Loading state={state} />;
  return <NoticeEditor key={state.data.notice} initial={state.data.notice} onSaved={reload} />;
}

function NoticeEditor({ initial, onSaved }: { initial: string; onSaved: () => void }) {
  const [text, setText] = useState(initial);
  const [message, setMessage] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  async function save(value: string) {
    setWorking(true);
    setMessage(null);
    const ok = await adminPost("/api/admin/settings", { notice: value }).catch(() => false);
    setWorking(false);
    if (!ok) {
      setMessage("저장이 안 됐어요.");
      return;
    }
    setMessage(value ? "공지를 올렸어요. 홈 화면 맨 위에 보여요." : "공지를 내렸어요.");
    onSaved();
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="홈 화면 공지">
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value.slice(0, MAX))}
          rows={4}
          placeholder="예: 12월 13일 대회 시연 중이에요. 성심당 두쫀쿠, 자석 소문으로 시험해 보세요."
          className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-[15px] outline-none focus:ring-2 focus:ring-blue-500"
        />
        <p className="mt-1 text-right text-[12px] text-slate-400">
          {text.length}/{MAX}
        </p>
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            disabled={working || text.trim() === initial}
            onClick={() => save(text.trim())}
            className="h-10 rounded-lg bg-slate-900 px-4 text-[14px] font-semibold text-white disabled:opacity-40"
          >
            공지 올리기
          </button>
          {initial && (
            <button
              type="button"
              disabled={working}
              onClick={() => {
                setText("");
                save("");
              }}
              className="h-10 rounded-lg border border-slate-200 bg-white px-4 text-[14px] font-semibold text-slate-700 disabled:opacity-40"
            >
              공지 내리기
            </button>
          )}
        </div>
        {message && <p className="mt-2 text-[13px] text-slate-600">{message}</p>}
      </Panel>

      <Panel title="미리보기">
        {text.trim() ? (
          <div className="mx-auto max-w-sm rounded-2xl border border-slate-200 p-4">
            <div className="flex gap-2.5 rounded-2xl bg-blue-50 px-4 py-3 text-[14px] leading-relaxed break-keep text-blue-900">
              <span className="mt-0.5 shrink-0 rounded-md bg-blue-600 px-1.5 text-[11px] leading-5 font-bold text-white">
                공지
              </span>
              <p className="whitespace-pre-line">{text.trim()}</p>
            </div>
            <p className="mt-3 text-[17px] font-bold">인스타에서 본 그 소문,</p>
            <p className="text-[17px] font-bold text-slate-300">기사로는 어떻게 나왔을까요?</p>
          </div>
        ) : (
          <p className="text-[14px] text-slate-500">공지가 없으면 홈 화면에 아무것도 안 보여요.</p>
        )}
      </Panel>
    </div>
  );
}
