"use client";

import { useState } from "react";
import { lockMessage } from "@/lib/admin-roles";
import { LockIcon } from "./admin-lock";

type Target = { profileId: string } | { claimId: string } | { disputeId: string };

const SMALL_BUTTON =
  "h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-[12px] font-semibold hover:bg-slate-50 disabled:opacity-50";

const ERRORS: Record<string, string> = {
  is_admin: "관리자는 차단할 수 없어요.",
  not_found: "올린 사람을 찾지 못했어요.",
};

// 사용자 차단 버튼: 한 번 누르면 이유 칸이 열리고, 한 번 더 눌러야 차단된다 (일반 관리자 이상)
export function BlockButton({
  target,
  label = "차단",
  blocked = false,
  canModerate,
  onDone,
}: {
  target: Target;
  label?: string;
  blocked?: boolean;
  canModerate: boolean;
  onDone: (message: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [working, setWorking] = useState(false);

  async function send(nextBlocked: boolean) {
    setWorking(true);
    const response = await fetch("/api/admin/users/block", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ target, blocked: nextBlocked, reason: reason.trim() || undefined }),
    }).catch(() => null);
    const data = (await response?.json().catch(() => null)) as { error?: string } | null;
    setWorking(false);
    setOpen(false);
    setReason("");
    if (response?.ok) {
      onDone(nextBlocked ? "차단했어요. 이제 소문·이의 제기·근거 기사·학교 만들기를 못 해요." : "차단을 풀었어요.");
    } else {
      onDone(ERRORS[data?.error ?? ""] ?? "안 됐어요. 조금 있다가 다시 해 주세요.");
    }
  }

  if (blocked) {
    return (
      <button
        type="button"
        disabled={!canModerate || working}
        title={canModerate ? undefined : lockMessage("general")}
        onClick={() => send(false)}
        className={`${SMALL_BUTTON} text-slate-700`}
      >
        {!canModerate && <LockIcon className="mr-1 h-3 w-3" />}
        차단 풀기
      </button>
    );
  }

  if (open) {
    return (
      <span className="inline-flex flex-wrap items-center gap-1.5">
        <input
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={100}
          placeholder="이유 (선택)"
          autoFocus
          className="h-8 w-36 rounded-lg border border-slate-300 px-2 text-[12px]"
        />
        <button
          type="button"
          disabled={working}
          onClick={() => send(true)}
          className="h-8 rounded-lg bg-red-600 px-2.5 text-[12px] font-semibold text-white disabled:opacity-50"
        >
          정말 차단
        </button>
        <button type="button" onClick={() => setOpen(false)} className={`${SMALL_BUTTON} text-slate-700`}>
          취소
        </button>
      </span>
    );
  }

  return (
    <button
      type="button"
      disabled={!canModerate}
      title={canModerate ? undefined : lockMessage("general")}
      onClick={() => setOpen(true)}
      className={`${SMALL_BUTTON} text-red-600`}
    >
      {!canModerate && <LockIcon className="mr-1 h-3 w-3" />}
      {label}
    </button>
  );
}
