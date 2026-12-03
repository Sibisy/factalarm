"use client";

import { useEffect, useState } from "react";
import { ACCOUNT_CHANGED } from "@/lib/account";
import { checkUnseenTitles, logActivity, NEW_TITLES, requestTitleCheck, type PublicTitle } from "@/lib/titles/client";
import { TitleToast } from "./title-toast";

// 앱 전체에 한 번 붙는다.
// - 앱을 열거나 다시 볼 때 칭호 조건을 확인한다 (오늘 접속 기록도 이때 남는다)
// - 새 칭호가 오면 하나씩 알림을 띄운다 (관리자가 준 칭호도: 켤 때와 보고 있는 동안 20초마다 확인)
// - 자정 0시 0분에 앱을 보고 있으면 기록한다 (신데렐라)
export function TitleWatcher() {
  const [queue, setQueue] = useState<PublicTitle[]>([]);
  const [key, setKey] = useState(0);

  useEffect(() => {
    requestTitleCheck(1500);

    const onVisible = () => {
      if (document.visibilityState === "visible") requestTitleCheck(1000);
    };
    const onNew = (event: Event) => {
      const titles = (event as CustomEvent<PublicTitle[]>).detail;
      setQueue((current) => [...current, ...titles.filter((t) => !current.some((c) => c.id === t.id))]);
    };
    const onAccount = () => requestTitleCheck(300);

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener(NEW_TITLES, onNew);
    window.addEventListener(ACCOUNT_CHANGED, onAccount);

    // 자정 확인: 한국 시간 23:59:30~00:01:00 사이에 화면이 켜져 있으면 한 번 보낸다
    let sentFor = "";
    const tick = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      const kst = new Date(Date.now() + 9 * 3600_000);
      const h = kst.getUTCHours();
      const m = kst.getUTCMinutes();
      const s = kst.getUTCSeconds();
      const near = (h === 0 && m === 0) || (h === 23 && m === 59 && s >= 30);
      const day = new Date(Date.now() + 9 * 3600_000 + 60_000).toISOString().slice(0, 10);
      if (near && sentFor !== day) {
        sentFor = day;
        logActivity("midnight");
      }
    }, 10_000);

    // 관리자가 준 칭호: 화면을 보고 있는 동안 20초마다 확인한다
    const poll = setInterval(() => {
      if (document.visibilityState === "visible") checkUnseenTitles();
    }, 20_000);

    return () => {
      clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener(NEW_TITLES, onNew);
      window.removeEventListener(ACCOUNT_CHANGED, onAccount);
      clearInterval(tick);
    };
  }, []);

  const current = queue[0];
  if (!current) return null;
  return (
    <TitleToast
      key={`${current.id}-${key}`}
      title={current}
      href={`/app/titles#title-${current.id}`}
      onDone={() => {
        setQueue((q) => q.slice(1));
        setKey((k) => k + 1);
      }}
    />
  );
}
