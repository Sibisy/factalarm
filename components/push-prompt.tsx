"use client";

import { useEffect, useState } from "react";
import { enablePush, hasPushSubscription, isPushSupported } from "@/lib/push-client";

type Status = "hidden" | "ready" | "working" | "enabled" | "denied" | "error";

const MESSAGES: Partial<Record<Status, string>> = {
  enabled: "알림이 켜져 있어요.",
  denied: "알림이 꺼져 있어요. 휴대폰 설정에서 팩트알림 알림을 허용해 주세요.",
  error: "알림을 켜지 못했어요. 잠시 후 다시 시도해 주세요.",
};

export function PushPrompt({ alwaysShow = false }: { alwaysShow?: boolean }) {
  const [status, setStatus] = useState<Status>("hidden");

  useEffect(() => {
    if (!isPushSupported()) return;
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

  return (
    <section className="rounded-2xl bg-blue-50 px-4 py-4">
      {status === "ready" || status === "working" ? (
        <>
          <p className="font-semibold">새 소식을 알림으로 받아 보세요</p>
          <p className="mt-1 text-sm text-slate-600">정정·반박 보도가 나오면 바로 알려 드려요.</p>
          <button
            type="button"
            disabled={status === "working"}
            onClick={handleEnable}
            className="mt-3 w-full rounded-xl bg-blue-600 py-3 font-bold text-white disabled:opacity-50"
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
