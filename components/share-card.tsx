"use client";

import { useEffect, useState } from "react";
import { logActivity } from "@/lib/titles/client";

type Status = "idle" | "working" | "copied" | "failed";

// 요약 카드 이미지를 보여주고, 폰 공유창으로 보내거나 저장한다.
export function ShareCard({
  claimId,
  version,
}: {
  claimId: string;
  version: number;
}) {
  const [status, setStatus] = useState<Status>("idle");
  const [open, setOpen] = useState(false);

  // 크게 본 카드는 Esc로도 닫는다
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) =>
      event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);
  const imageUrl = `/app/claims/${claimId}/card?v=${version}`;
  const fileName = `팩트알림-${claimId.slice(0, 8)}.png`;

  async function share() {
    setStatus("working");
    const pageUrl = `${location.origin}/app/claims/${claimId}`;
    try {
      const blob = await fetch(imageUrl).then((response) => response.blob());
      const file = new File([blob], fileName, { type: "image/png" });

      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: "팩트알림",
          url: pageUrl,
        });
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
      <h2 className="type-h2">요약 카드</h2>

      {/* 폰: 카드 이미지를 크게 보여주고 아래에 버튼 */}
      <div className="@5xl:hidden">
        <p className="mt-1 text-[14px] text-slate-600">
          친구한테 보내면 기사로 어떻게 나왔는지 바로 볼 수 있어요.
        </p>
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
            className="h-12 flex-1 rounded-xl bg-blue-700 text-[15px] font-semibold text-white active:bg-blue-800 disabled:opacity-50"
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
      </div>

      {/* 넓은 화면: 썸네일 + 설명 + 버튼을 한 줄에. 썸네일을 누르면 크게 본다 */}
      <div className="mt-3 hidden items-center gap-4 @5xl:flex">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="요약 카드 크게 보기"
          className="shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 active:opacity-80"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt=""
            width={96}
            height={96}
            className="h-24 w-24 object-cover"
          />
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] text-slate-600">
            친구한테 보내면 기사로 어떻게 나왔는지 바로 볼 수 있어요.
          </p>
          <div className="mt-2.5 flex gap-2">
            <button
              type="button"
              onClick={share}
              disabled={status === "working"}
              className="h-10 rounded-lg bg-blue-700 px-4 text-[14px] font-semibold text-white active:bg-blue-800 disabled:opacity-50"
            >
              공유하기
            </button>
            <a
              href={imageUrl}
              download={fileName}
              className="flex h-10 items-center rounded-lg bg-slate-100 px-4 text-[14px] font-semibold text-slate-700"
            >
              저장
            </a>
          </div>
        </div>
      </div>
      {status === "copied" && (
        <p className="mt-2 text-[13px] text-slate-600">링크를 복사했어요.</p>
      )}
      {status === "failed" && (
        <p className="mt-2 text-[13px] text-slate-600">
          공유가 안 됐어요. 이미지 저장으로 보내 주세요.
        </p>
      )}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="요약 카드"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-5"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt="소문과 기사 요약 카드"
            width={1080}
            height={1080}
            className="aspect-square w-full max-w-md rounded-2xl bg-white"
          />
        </div>
      )}
    </section>
  );
}
