"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { logActivity } from "@/lib/titles/client";

// 머리글 로고. 짧은 시간 안에 10번 연속 누르면 기록한다 (숨은 칭호 만지작).
export function LogoLink() {
  const taps = useRef<number[]>([]);
  const sent = useRef(false);

  function onTap() {
    const now = Date.now();
    taps.current = [...taps.current.filter((t) => now - t < 4000), now];
    if (taps.current.length >= 10 && !sent.current) {
      sent.current = true;
      logActivity("logo_tap");
    }
  }

  return (
    <Link href="/app" onClick={onTap} className="flex shrink-0 items-center gap-2 active:opacity-70">
      <Image src="/icons/icon-192.png" alt="" width={28} height={28} className="rounded-lg" priority />
      <span className="text-lg font-bold whitespace-nowrap">팩트알림</span>
    </Link>
  );
}
