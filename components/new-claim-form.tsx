"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CATEGORIES, type Category } from "@/lib/categories";
import { newClaimSchema, registerClaim } from "@/lib/claims";
import { findUrl } from "@/lib/url";

export function NewClaimForm({ sharedUrl }: { sharedUrl?: string }) {
  const router = useRouter();
  const [link, setLink] = useState(sharedUrl ?? "");
  const [text, setText] = useState("");
  const [category, setCategory] = useState<Category>("other");
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function chooseCategory(value: Category, template: string) {
    setCategory(value);
    if (text.trim() === "" || CATEGORIES.some((item) => item.template === text)) {
      setText(template);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;

    const parsed = newClaimSchema.safeParse({ url: findUrl(link) ?? link, text, category });
    if (!parsed.success) {
      setMessage(parsed.error.issues[0].message);
      return;
    }

    setSubmitting(true);
    setMessage(null);
    try {
      const claimId = await registerClaim(parsed.data);
      router.push(`/claims/${claimId}`);
    } catch (error) {
      console.error("게시물 등록 실패", error);
      setMessage("등록하지 못했어요. 잠시 후 다시 시도해 주세요.");
      setSubmitting(false);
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
        <legend className="font-semibold">어떤 유형인가요?</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {CATEGORIES.map(({ value, label, template }) => (
            <button
              key={value}
              type="button"
              aria-pressed={category === value}
              onClick={() => chooseCategory(value, template)}
              className={`rounded-full px-4 py-2 font-semibold ${
                category === value ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>

      <label className="block">
        <span className="font-semibold">어떤 내용이 궁금하세요?</span>
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={300}
          placeholder="한 문장으로 적어 주세요"
          className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3"
        />
      </label>

      {message && (
        <p role="alert" className="rounded-xl bg-amber-100 px-4 py-3 text-sm text-amber-900">
          {message}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-xl bg-blue-600 py-4 text-lg font-bold text-white disabled:opacity-50"
      >
        {submitting ? "등록하는 중…" : "알림 받기"}
      </button>
    </form>
  );
}
