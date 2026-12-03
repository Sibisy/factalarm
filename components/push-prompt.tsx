"use client";

import { useEffect, useState } from "react";
import { enablePush, hasPushSubscription, isPushSupported } from "@/lib/push-client";
import { SkeletonCard } from "./skeleton";

type Status = "hidden" | "checking" | "unsupported" | "ready" | "working" | "enabled" | "denied" | "error";

const MESSAGES: Partial<Record<Status, string>> = {
  enabled: "알림이 켜져 있어요.",
  denied: "알림이 막혀 있어요. 폰 설정에서 팩트알림 알림을 켜 주세요.",
  error: "알림을 못 켰어요. 조금 있다가 다시 해 주세요.",
  unsupported: "이 브라우저에서는 알림을 받을 수 없어요. 안드로이드 크롬에서 홈 화면에 추가하면 받을 수 있어요.",
};

export function PushPrompt({ alwaysShow = false }: { alwaysShow?: boolean }) {
  // 설정 화면(alwaysShow)에서는 확인하는 동안 모양만 보여주고, 홈에서는 아무것도 안 보여준다
  const [status, setStatus] = useState<Status>(alwaysShow ? "checking" : "hidden");

  useEffect(() => {
    // 지원 안 하는 브라우저도 비동기로 알려서 effect 안에서 바로 상태를 바꾸지 않는다
    if (!isPushSupported()) {
      if (alwaysShow) queueMicrotask(() => setStatus("unsupported"));
      return;
    }
    hasPushSubscription()
      .then((subscribed) => {
        if (subscribed) setStatus(alwaysShow ? "enabled" : "hidden");
        else setStatus(Notification.permission === "denied" ? "denied" : "ready");
      })
      .catch((error) => console.error("알림 상태 확인 실패", error));
  }, [alwaysShow]);

  async function handleEnable() {
    setStatus("working");
    try {
      setStatus((await enablePush()) ? "enabled" : "denied");
    } catch (error) {
      console.error("알림 켜기 실패", error);
      setStatus("error");
    }
  }

  if (status === "hidden") return null;
  if (status === "checking") return <SkeletonCard lines={1} button />;

  // 홈에서는 작은 안내 줄: 앱의 주 버튼(등록)과 같은 무게로 보이지 않게 한다
  if (!alwaysShow) {
    if (status !== "ready" && status !== "working") return null;
    return (
      <section className="flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700">
          <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16z" />
            <path d="M10 21h4" />
          </svg>
        </span>
        <p className="min-w-0 flex-1 text-[14px] text-slate-700">새 기사가 나오면 알림 받기</p>
        <button
          type="button"
          disabled={status === "working"}
          onClick={handleEnable}
          className="h-9 shrink-0 rounded-lg bg-slate-900 px-3.5 text-[13px] font-semibold text-white disabled:opacity-50"
        >
          켜기
        </button>
      </section>
    );
  }

  return (
    <section className="rounded-2xl bg-slate-50 px-4 py-4">
      {status === "ready" || status === "working" ? (
        <>
          <p className="font-semibold">새 기사가 나오면 알림 받기</p>
          <p className="mt-1 text-sm text-slate-600">반박이나 정정 기사가 나오면 바로 울려요.</p>
          <button
            type="button"
            disabled={status === "working"}
            onClick={handleEnable}
            className="mt-3 w-full rounded-xl bg-blue-700 py-3 font-bold text-white disabled:opacity-50"
          >
            알림 켜기
          </button>
        </>
      ) : (
        <p className="text-sm text-slate-700">{MESSAGES[status]}</p>
      )}
    </section>
  );
}
