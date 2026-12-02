"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { TIER_LABEL, TOAST_DURATION, toastEffects } from "@/lib/titles/tiers";
import { TIER_ACCENT, TitleEmblem, type EmblemLook, type TitleView } from "./title-badge";

// 반짝이 가루 위치 (메달 주변)
const SPARKLES = [
  { left: 10, top: 8, delay: 300 },
  { left: 46, top: 4, delay: 500 },
  { left: 4, top: 40, delay: 650 },
  { left: 52, top: 36, delay: 420 },
  { left: 28, top: 0, delay: 800 },
];

// 새 칭호 알림: 위에서 내려왔다가 올라간다. 누르면 칭호 도감의 그 칭호로 간다.
export function TitleToast({
  title,
  href,
  onDone,
  look = "facet",
}: {
  title: TitleView;
  href: string;
  onDone: () => void;
  look?: EmblemLook;
}) {
  const [leaving, setLeaving] = useState(false);
  const fx = toastEffects(title.tier);
  const duration = TOAST_DURATION[title.tier];
  const big = title.tier === "diamond" || title.tier === "special";
  const dark = title.tier === "special";
  const accent = TIER_ACCENT[title.tier];

  useEffect(() => {
    if (fx.vibrate) navigator.vibrate?.(title.tier === "special" ? [60, 40, 90] : 70);
    const leave = setTimeout(() => setLeaving(true), duration);
    const done = setTimeout(onDone, duration + 320);
    return () => {
      clearTimeout(leave);
      clearTimeout(done);
    };
    // 알림 하나당 한 번만 돈다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      {fx.dim && (
        <div
          className="title-dim pointer-events-none fixed inset-0 z-40 bg-black/45"
          style={{ ["--dim-duration" as string]: `${duration + 320}ms` }}
        />
      )}
      {fx.edgeGlow && (
        <div
          className="title-edge pointer-events-none fixed inset-0 z-40"
          style={{ boxShadow: `inset 0 0 48px 6px ${accent}66` }}
        />
      )}
      <Link
        href={href}
        onClick={onDone}
        data-leaving={leaving}
        role="status"
        className={`title-toast fixed top-3 left-1/2 z-50 flex w-[min(92vw,380px)] items-center gap-3 overflow-hidden rounded-2xl shadow-[0_10px_30px_rgba(0,0,0,0.18)] ${
          big ? "p-3.5" : "p-3"
        } ${dark ? "bg-[#12151b] ring-1 ring-[#b8902a]" : "bg-white ring-1 ring-black/5"}`}
      >
        <span className="relative shrink-0">
          <TitleEmblem tier={title.tier} name={title.name} look={look} size={big ? 48 : 40} />
          {fx.sparkles &&
            SPARKLES.map((s, i) => (
              <span
                key={i}
                className="title-sparkle absolute h-1.5 w-1.5 rounded-full"
                style={{ left: s.left, top: s.top, animationDelay: `${s.delay}ms`, background: accent }}
              />
            ))}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] leading-4 font-semibold" style={{ color: accent }}>
            {TIER_LABEL[title.tier]} 칭호 획득
          </span>
          <span
            className={`block truncate font-bold ${big ? "text-[16px]" : "text-[15px]"} leading-6 ${
              dark ? "text-white" : "text-slate-900"
            }`}
          >
            {title.name}
          </span>
          {title.condition && (
            <span className={`line-clamp-2 text-[12px] leading-4 font-normal ${dark ? "text-slate-400" : "text-slate-500"}`}>
              {title.condition}
            </span>
          )}
        </span>
        <svg viewBox="0 0 16 16" className={`h-4 w-4 shrink-0 ${dark ? "text-slate-500" : "text-slate-300"}`} aria-hidden>
          <path d="M6 3.5L10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {fx.shine && (
          <span
            className="title-shine pointer-events-none absolute inset-y-0 left-0 w-1/3"
            style={{
              background: `linear-gradient(90deg, transparent, ${dark ? "rgba(245,197,66,0.35)" : `${accent}2e`}, transparent)`,
            }}
          />
        )}
      </Link>
    </>
  );
}
