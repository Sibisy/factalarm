"use client";

import { useState, type FormEvent } from "react";
import { followClaim } from "@/lib/claims";
import {
  disputeSchema,
  submitDispute,
  submitEvidence,
  type EvidenceResult,
} from "@/lib/community";

const EVIDENCE_MESSAGES: Record<Exclude<EvidenceResult, "checked">, string> = {
  too_many: "오늘은 더 낼 수 없어요. 내일 다시 시도해 주세요.",
  unreadable: "이 링크는 읽을 수 없어요. https로 시작하는 기사 주소인지 확인해 주세요.",
  failed: "처리하지 못했어요. 잠시 후 다시 시도해 주세요.",
};

export function FollowButton({ claimId, onFollowed }: { claimId: string; onFollowed: () => void }) {
  const [working, setWorking] = useState(false);

  async function handleClick() {
    setWorking(true);
    try {
      await followClaim(claimId);
      onFollowed();
    } catch (error) {
      console.error("팔로우 실패", error);
      setWorking(false);
    }
  }

  return (
    <button
      type="button"
      disabled={working}
      onClick={handleClick}
      className="w-full rounded-xl bg-blue-600 py-3 font-bold text-white disabled:opacity-50"
    >
      나도 궁금해요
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
      setMessage("확인했어요. 이 게시물과 관련 있는 기사면 목록에 보여 드려요.");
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
          낸 기사는 &apos;판단 보류&apos;로 함께 보여 줘요. 이름은 표시되지 않고, 증거 단계에는
          반영되지 않아요.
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
          {working ? "확인하는 중…" : "기사 내기"}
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
      console.error("이의 제기 실패", error);
      setMessage("보내지 못했어요. 잠시 후 다시 시도해 주세요.");
    }
  }

  if (sent) return <p className="text-sm text-slate-700">보내 줘서 고마워요. 확인해 볼게요.</p>;

  return (
    <details className="rounded-2xl border border-slate-200 px-4 py-3">
      <summary className="font-semibold">이 판단이 이상해요</summary>
      <form onSubmit={handleSubmit} className="mt-3 space-y-3">
        <textarea
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={500}
          rows={3}
          placeholder="어떤 점이 이상한가요?"
          className="w-full rounded-xl border border-slate-300 px-4 py-3"
        />
        <input
          value={evidenceUrl}
          onChange={(event) => setEvidenceUrl(event.target.value)}
          inputMode="url"
          autoComplete="off"
          placeholder="근거 기사 링크 (선택)"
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
