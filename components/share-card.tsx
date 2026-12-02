"use client";

import { useState } from "react";
import { logActivity } from "@/lib/titles/client";

type Status = "idle" | "working" | "copied" | "failed";

// 요약 카드 이미지를 보여주고, 폰 공유창으로 보내거나 저장한다.
export function ShareCard({ claimId, version }: { claimId: string; version: number }) {
  const [status, setStatus] = useState<Status>("idle");
  const imageUrl = `/claims/${claimId}/card?v=${version}`;
  const fileName = `팩트알림-${claimId.slice(0, 8)}.png`;

  async function share() {
    setStatus("working");
    const pageUrl = `${location.origin}/claims/${claimId}`;
    try {
      const blob = await fetch(imageUrl).then((response) => response.blob());
      const file = new File([blob], fileName, { type: "image/png" });

      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "팩트알림", url: pageUrl });
        logActivity("share_claim", claimId);
        setStatus("idle");
      } else if (navigator.share) {
        await navigator.share({ title: "팩트알림", url: pageUrl });
        logActivity("share_claim", claimId);
        setStatus("idle");
      } else {
        await navigator.clipboard.writeText(pageUrl);
        logActivity("copy_link");
        setStatus("copied");
      }
    } catch (error) {
      // 공유창을 그냥 닫은 경우는 실패로 보지 않는다.
      if (error instanceof DOMException && error.name === "AbortError") {
        setStatus("idle");
        return;
      }
      console.error("카드 공유 실패", error);
      setStatus("failed");
    }
  }

  return (
    <section>
      <h2 className="text-xl font-bold">요약 카드</h2>
      <p className="mt-1 text-[14px] text-slate-500">친구한테 보내면 지금까지 나온 기사 내용을 한눈에 볼 수 있어요.</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imageUrl}
        alt="소문과 기사 요약 카드"
        width={1080}
        height={1080}
        className="mt-3 aspect-square w-full rounded-2xl border border-slate-200 bg-slate-50"
      />
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={share}
          disabled={status === "working"}
          className="h-12 flex-1 rounded-xl bg-blue-600 text-[15px] font-semibold text-white active:bg-blue-700 disabled:opacity-50"
        >
          카드 공유하기
        </button>
        <a
          href={imageUrl}
          download={fileName}
          className="flex h-12 flex-1 items-center justify-center rounded-xl bg-slate-100 text-[15px] font-semibold text-slate-700"
        >
          이미지 저장
        </a>
      </div>
      {status === "copied" && <p className="mt-2 text-[13px] text-slate-500">링크를 복사했어요.</p>}
      {status === "failed" && (
        <p className="mt-2 text-[13px] text-slate-500">공유가 안 됐어요. 이미지 저장으로 보내 주세요.</p>
      )}
    </section>
  );
}
