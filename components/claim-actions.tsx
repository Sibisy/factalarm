"use client";

import { useState, type FormEvent } from "react";
import { followClaim, unfollowClaim } from "@/lib/claims";
import { canJudge, type JudgmentInput } from "@/lib/judgment";
import { saveJudgment } from "@/lib/judgment-client";
import type { Stage } from "@/lib/stage-labels";
import { BLOCK_MESSAGES, blockReasonOf } from "@/lib/write-guard";
import { JudgmentSheet } from "./judgment";
import {
  disputeSchema,
  submitDispute,
  submitEvidence,
  type EvidenceResult,
} from "@/lib/community";

const EVIDENCE_MESSAGES: Record<Exclude<EvidenceResult, "checked">, string> = {
  too_many: BLOCK_MESSAGES.too_many,
  blocked: BLOCK_MESSAGES.blocked,
  paused: BLOCK_MESSAGES.paused,
  unreadable: "기사를 읽을 수 없는 주소예요. https로 시작하는 기사 링크를 넣어 주세요.",
  failed: "잘 안 됐어요. 조금 있다가 다시 해 주세요.",
};

// 궁금해요를 누르면, 아직 결과가 안 난 소문이면 내 판단 창을 먼저 띄운다
export function FollowButton({ claimId, stage, onFollowed }: { claimId: string; stage: Stage; onFollowed: () => void }) {
  const [working, setWorking] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleClick() {
    setWorking(true);
    try {
      await followClaim(claimId);
      if (canJudge(stage)) {
        setSheet(true);
        return;
      }
      onFollowed();
    } catch (error) {
      console.error("팔로우 실패", error);
      setWorking(false);
    }
  }

  async function judged(input: JudgmentInput | null) {
    setSaving(true);
    if (input) await saveJudgment(claimId, input).catch((error) => console.error("판단 저장 실패", error));
    setSheet(false);
    onFollowed();
  }

  if (sheet) return <JudgmentSheet working={saving} onDone={judged} />;

  return (
    <button
      type="button"
      disabled={working}
      onClick={handleClick}
      className="w-full rounded-xl bg-blue-700 py-3 font-bold text-white disabled:opacity-50"
    >
      나도 궁금해요
    </button>
  );
}

// 궁금해요 취소 (작게 보여준다)
export function UnfollowButton({ claimId, onUnfollowed }: { claimId: string; onUnfollowed: () => void }) {
  const [working, setWorking] = useState(false);

  async function handleClick() {
    setWorking(true);
    try {
      await unfollowClaim(claimId);
      onUnfollowed();
    } catch (error) {
      console.error("궁금해요 취소 실패", error);
    } finally {
      setWorking(false);
    }
  }

  return (
    <button
      type="button"
      disabled={working}
      onClick={handleClick}
      className="mx-auto block py-2 text-[13px] text-slate-500 underline underline-offset-2 disabled:opacity-50"
    >
      궁금해요 취소
    </button>
  );
}

export function EvidenceForm({ claimId, onAdded }: { claimId: string; onAdded: () => void }) {
  const [url, setUrl] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setWorking(true);
    setMessage(null);

    const result = await submitEvidence(claimId, url.trim()).catch((): EvidenceResult => "failed");
    setWorking(false);

    if (result === "checked") {
      setUrl("");
      setMessage("받았어요. 관련 있는 기사면 목록에 올라가요.");
      onAdded();
    } else {
      setMessage(EVIDENCE_MESSAGES[result]);
    }
  }

  return (
    <details className="rounded-2xl border border-slate-200 px-4 py-3">
      <summary className="font-semibold">근거 기사 추가하기</summary>
      <form onSubmit={handleSubmit} className="mt-3 space-y-3">
        <p className="text-sm text-slate-600">
          학생이 낸 기사는 판단 보류로 들어가요. 누가 냈는지는 안 보이고, 단계도
          바뀌지 않아요.
        </p>
        <input
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          inputMode="url"
          autoComplete="off"
          required
          placeholder="https://"
          className="w-full rounded-xl border border-slate-300 px-4 py-3"
        />
        <button
          type="submit"
          disabled={working}
          className="w-full rounded-xl bg-slate-100 py-3 font-bold text-slate-800 disabled:opacity-50"
        >
          {working ? "읽는 중" : "기사 내기"}
        </button>
        {message && <p className="text-sm text-slate-700">{message}</p>}
      </form>
    </details>
  );
}

export function DisputeForm({ claimId }: { claimId: string }) {
  const [reason, setReason] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    const parsed = disputeSchema.safeParse({ reason, evidenceUrl: evidenceUrl.trim() });
    if (!parsed.success) {
      setMessage(parsed.error.issues[0].message);
      return;
    }

    try {
      await submitDispute(claimId, parsed.data.reason, parsed.data.evidenceUrl);
      setSent(true);
    } catch (error) {
      const reason = blockReasonOf(error);
      if (!reason) console.error("이의 제기 실패", error);
      setMessage(reason ? BLOCK_MESSAGES[reason] : "못 보냈어요. 조금 있다가 다시 해 주세요.");
    }
  }

  if (sent) return <p className="text-sm text-slate-700">고마워요. 저희가 확인해 볼게요.</p>;

  return (
    <details className="rounded-2xl border border-slate-200 px-4 py-3">
      <summary className="font-semibold">이 판단이 이상해요</summary>
      <form onSubmit={handleSubmit} className="mt-3 space-y-3">
        <textarea
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={500}
          rows={3}
          placeholder="뭐가 이상했는지 적어 주세요"
          className="w-full rounded-xl border border-slate-300 px-4 py-3"
        />
        <input
          value={evidenceUrl}
          onChange={(event) => setEvidenceUrl(event.target.value)}
          inputMode="url"
          autoComplete="off"
          placeholder="근거 기사 링크, 없으면 비워 둬도 돼요"
          className="w-full rounded-xl border border-slate-300 px-4 py-3"
        />
        <button type="submit" className="w-full rounded-xl bg-slate-100 py-3 font-bold text-slate-800">
          보내기
        </button>
        {message && <p className="text-sm text-amber-800">{message}</p>}
      </form>
    </details>
  );
}
