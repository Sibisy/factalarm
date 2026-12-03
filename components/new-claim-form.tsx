"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CATEGORIES, type Category } from "@/lib/categories";
import { newClaimSchema, registerClaim, type NewClaim } from "@/lib/claims";
import type { JudgmentInput } from "@/lib/judgment";
import { saveJudgment } from "@/lib/judgment-client";
import { maskClaimText } from "@/lib/privacy-client";
import { MASK_LABEL, type MaskFinding } from "@/lib/privacy-mask";
import { findUrl } from "@/lib/url";
import { assertCanWrite, BLOCK_MESSAGES, blockReasonOf } from "@/lib/write-guard";
import { JudgmentSheet } from "./judgment";

export function NewClaimForm({ sharedUrl }: { sharedUrl?: string }) {
  const router = useRouter();
  const [link, setLink] = useState(sharedUrl ?? "");
  const [text, setText] = useState("");
  const [category, setCategory] = useState<Category>("other");
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [checking, setChecking] = useState(false);
  // 개인정보를 가렸으면 올리기 전에 보여주고 확인받는다
  const [pending, setPending] = useState<{ claim: NewClaim; findings: MaskFinding[] } | null>(null);
  const [judging, setJudging] = useState<NewClaim | null>(null);

  // 고른 종류의 예시 문장은 입력칸 안내 글로만 보여준다 (값으로 넣으면 쓴 글 앞에 붙어 버린다)
  const example = CATEGORIES.find((item) => item.value === category)?.template || "한 문장으로 짧게";

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;

    const parsed = newClaimSchema.safeParse({ url: findUrl(link) ?? link, text, category });
    if (!parsed.success) {
      setMessage(parsed.error.issues[0].message);
      return;
    }

    setSubmitting(true);
    setChecking(true);
    setMessage(null);
    const masked = await maskClaimText(parsed.data.text);
    setChecking(false);
    if (masked.findings.length > 0) {
      setPending({ claim: { ...parsed.data, text: masked.text }, findings: masked.findings });
      setSubmitting(false);
      return;
    }
    await submit(parsed.data);
  }

  // 등록하면 바로 첫 확인 결과가 나오므로, 등록 전에 내 판단을 먼저 받는다
  // 관리자가 막아 뒀으면 판단을 고르기 전에 먼저 알려준다
  async function submit(claim: NewClaim) {
    setSubmitting(true);
    const reason = await assertCanWrite("claims").then(
      () => null,
      (error) => blockReasonOf(error),
    );
    setSubmitting(false);
    if (reason) {
      setMessage(BLOCK_MESSAGES[reason]);
      return;
    }
    setJudging(claim);
  }

  async function register(claim: NewClaim, judgment: JudgmentInput | null) {
    setSubmitting(true);
    try {
      const claimId = await registerClaim(claim);
      // 판단 저장이 실패해도 등록은 그대로 진행한다 (이미 결과가 난 같은 소문이면 저장되지 않음)
      if (judgment) await saveJudgment(claimId, judgment).catch((error) => console.error("판단 저장 실패", error));
      router.push(`/app/claims/${claimId}`);
    } catch (error) {
      const reason = blockReasonOf(error);
      if (!reason) console.error("게시물 등록 실패", error);
      setMessage(reason ? BLOCK_MESSAGES[reason] : "등록이 안 됐어요. 조금 있다가 다시 해 주세요.");
      setSubmitting(false);
      setJudging(null);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {!sharedUrl && (
        <label className="block">
          <span className="font-semibold">게시물 링크</span>
          <input
            value={link}
            onChange={(event) => setLink(event.target.value)}
            inputMode="url"
            autoComplete="off"
            placeholder="https://www.instagram.com/p/..."
            className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3"
          />
        </label>
      )}

      <fieldset>
        <legend className="font-semibold">어떤 소문이에요?</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {CATEGORIES.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={category === value}
              onClick={() => setCategory(value)}
              className={`rounded-full px-4 py-2 font-semibold ${
                category === value ? "bg-blue-700 text-white" : "bg-slate-100 text-slate-700"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>

      <label className="block">
        <span className="font-semibold">뭐가 궁금해요?</span>
        <input
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setPending(null);
          }}
          maxLength={300}
          placeholder={example}
          className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3"
        />
      </label>

      {message && (
        <p role="alert" className="rounded-xl bg-amber-100 px-4 py-3 text-sm text-amber-900">
          {message}
        </p>
      )}

      {pending ? (
        <MaskConfirm
          text={pending.claim.text}
          findings={pending.findings}
          submitting={submitting}
          onConfirm={() => submit(pending.claim)}
          onEdit={() => setPending(null)}
        />
      ) : (
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-blue-700 py-4 text-lg font-bold text-white disabled:opacity-50"
        >
          {checking ? "개인정보 확인하는 중" : submitting ? "등록하는 중" : "알림 받기"}
        </button>
      )}

      {judging && <JudgmentSheet working={submitting} onDone={(judgment) => register(judging, judgment)} />}
    </form>
  );
}

// 가린 개인정보를 보여주고 확인받는다
function MaskConfirm({
  text,
  findings,
  submitting,
  onConfirm,
  onEdit,
}: {
  text: string;
  findings: MaskFinding[];
  submitting: boolean;
  onConfirm: () => void;
  onEdit: () => void;
}) {
  const kinds = [...new Set(findings.map((f) => MASK_LABEL[f.kind]))];
  return (
    <section className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
      <div>
        <p className="font-bold text-amber-900">개인정보를 가렸어요</p>
        <p className="mt-0.5 text-[14px] text-amber-800">{kinds.join(", ")} 부분을 바꿔서 올려요. 친구들에게는 아래처럼 보여요.</p>
      </div>
      <p className="rounded-xl bg-white px-3 py-2.5 text-[15px] leading-6 text-slate-800">{text}</p>
      <ul className="flex flex-wrap gap-1.5">
        {findings.map((f, i) => (
          <li key={i} className="rounded-md bg-white px-2 py-0.5 text-[12px] text-slate-600">
            <span className="line-through">{f.original}</span> → {MASK_LABEL[f.kind]}
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onEdit}
          disabled={submitting}
          className="h-12 flex-1 rounded-xl bg-white font-semibold text-slate-700 disabled:opacity-50"
        >
          다시 쓰기
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={submitting}
          className="h-12 flex-[2] rounded-xl bg-blue-700 font-bold text-white disabled:opacity-50"
        >
          {submitting ? "등록하는 중" : "가린 글로 올리기"}
        </button>
      </div>
    </section>
  );
}
