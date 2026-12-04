"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { TIER_LABEL, TOAST_DURATION, toastEffects } from "@/lib/titles/tiers";
import {
  TIER_ACCENT,
  TitleEmblem,
  type EmblemLook,
  type TitleView,
} from "./title-badge";

// 반짝이는 별빛 (동그란 점 대신)
function Glint({
  x,
  y,
  size,
  delay,
  color,
}: {
  x: number;
  y: number;
  size: number;
  delay: number;
  color: string;
}) {
  return (
    <svg
      viewBox="0 0 20 20"
      className="title-glint pointer-events-none absolute"
      style={{
        left: x,
        top: y,
        width: size,
        height: size,
        animationDelay: `${delay}ms`,
      }}
      aria-hidden
    >
      <path
        d="M10 0 L11.6 8.4 L20 10 L11.6 11.6 L10 20 L8.4 11.6 L0 10 L8.4 8.4 Z"
        fill={color}
      />
    </svg>
  );
}

const TOAST_GLINTS = [
  { x: -6, y: -4, size: 12, delay: 350 },
  { x: 34, y: -6, size: 9, delay: 600 },
  { x: 36, y: 30, size: 11, delay: 850 },
  { x: -4, y: 32, size: 8, delay: 1050 },
];

// 숨은 칭호: 먼저 "숨겨진 칭호 해방" 카드를 보여주고, 이만큼 뒤에 왼쪽으로 쓸어내며 원래 알림을 보여준다
const HIDDEN_INTRO = 1400;
// 쓸려 나가는 모양: "wave"는 물결치며 밀려감, "line"은 일자로 쭉 (되돌리려면 "line")
const HIDDEN_SWEEP: "wave" | "line" = "line";

// 알림이 막 뜬 순간의 터치는 원래 누르려던 버튼(시작하기 등)을 노린 것이다.
// 그래서 이 시간 동안은 알림이 터치를 받지 않는다 (위 알림은 아래로 통과, 가운데 연출은 무시).
const TOUCH_GRACE = 900;
function useArmed(ms = TOUCH_GRACE) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setArmed(true), ms);
    return () => clearTimeout(t);
  }, [ms]);
  return armed;
}

// 새 칭호 알림. 다이아·마스터는 화면 가운데 연출, 나머지는 위에서 내려오는 알림.
// 누르면 칭호 도감의 그 칭호로 간다.
export function TitleToast(props: {
  title: TitleView;
  href: string;
  onDone: () => void;
  look?: EmblemLook;
}) {
  if (props.title.tier === "admin") return <AdminToast {...props} />;
  if (props.title.tier === "diamond" || props.title.tier === "special")
    return <TitleReveal {...props} />;
  return <TopToast {...props} />;
}

// 관리자 칭호: 거창한 효과 없이 "○○ 관리자로 임명됐어요"만 잠깐 보여준다
const ADMIN_TOAST_DURATION = 3600;

function AdminToast({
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
  const armed = useArmed();

  useEffect(() => {
    const leave = setTimeout(() => setLeaving(true), ADMIN_TOAST_DURATION);
    const done = setTimeout(onDone, ADMIN_TOAST_DURATION + 320);
    return () => {
      clearTimeout(leave);
      clearTimeout(done);
    };
    // 알림 하나당 한 번만 돈다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Link
      href={href}
      onClick={onDone}
      data-leaving={leaving}
      role="status"
      className={`${armed ? "" : "pointer-events-none "}title-toast fixed top-3 left-1/2 z-50 flex w-[min(92vw,380px)] items-center gap-3 overflow-hidden rounded-2xl bg-white p-3 shadow-[0_10px_30px_rgba(0,0,0,0.18)] ring-1 ring-black/5`}
    >
      <TitleEmblem tier="admin" name={title.name} look={look} size={40} />
      <span className="min-w-0 flex-1">
        <span
          className="block text-[11px] leading-4 font-semibold"
          style={{ color: TIER_ACCENT.admin }}
        >
          관리자 임명
        </span>
        <span className="block truncate text-[15px] leading-6 font-bold text-slate-900">
          {title.name}로 임명됐어요
        </span>
      </span>
    </Link>
  );
}

function TopToast({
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
  const accent = TIER_ACCENT[title.tier];
  const rings = title.tier === "platinum";
  const intro = title.hidden ? HIDDEN_INTRO : 0;
  const armed = useArmed();

  useEffect(() => {
    const leave = setTimeout(() => setLeaving(true), duration + intro);
    const done = setTimeout(onDone, duration + intro + 320);
    return () => {
      clearTimeout(leave);
      clearTimeout(done);
    };
    // 알림 하나당 한 번만 돈다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      {fx.edgeGlow && (
        <div
          className="title-edge pointer-events-none fixed inset-0 z-40"
          style={{
            boxShadow: `inset 0 0 48px 6px ${accent}55`,
            animationDelay: `${200 + intro}ms`,
          }}
        />
      )}
      <Link
        href={href}
        onClick={onDone}
        data-leaving={leaving}
        role="status"
        className={`${armed ? "" : "pointer-events-none "}title-toast fixed top-3 left-1/2 z-50 flex w-[min(92vw,380px)] items-center gap-3 overflow-hidden rounded-2xl bg-white p-3 shadow-[0_10px_30px_rgba(0,0,0,0.18)] ring-1 ring-black/5`}
      >
        {title.hidden && HIDDEN_SWEEP === "wave" && (
          // 뒤에 조금 밝은 물결이 한 겹 더 따라가서 파도가 겹쳐 밀려가는 느낌
          <span
            className="title-wave absolute inset-0 z-10 bg-slate-600"
            style={{ animationDelay: `${intro + 110}ms` }}
            aria-hidden
          />
        )}
        {title.hidden && (
          <span
            className={`${HIDDEN_SWEEP === "wave" ? "title-wave" : "title-hidden-cover"} absolute inset-0 z-10 flex items-center gap-3 bg-slate-900 p-3`}
            style={{ animationDelay: `${intro}ms` }}
            aria-hidden
          >
            <span className="relative shrink-0 opacity-60 grayscale">
              <TitleEmblem tier={title.tier} look={look} size={40} />
              <span className="absolute inset-0 flex items-center justify-center text-[18px] font-black text-white">
                ?
              </span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] leading-4 font-semibold text-white/50">
                숨은 칭호
              </span>
              <span className="block text-[15px] leading-6 font-bold text-white">
                숨겨진 칭호가 해방됐어요
              </span>
            </span>
          </span>
        )}
        <span
          className={`flex min-w-0 flex-1 items-center gap-3 ${title.hidden ? "title-hidden-content" : ""}`}
          style={title.hidden ? { animationDelay: `${intro}ms` } : undefined}
        >
          <span className="relative shrink-0">
            {rings &&
              [0, 1].map((i) => (
                <span
                  key={i}
                  className="title-ring pointer-events-none absolute inset-0 rounded-full border-2"
                  style={{
                    borderColor: accent,
                    animationDelay: `${250 + intro + i * 350}ms`,
                  }}
                />
              ))}
            <TitleEmblem
              tier={title.tier}
              name={title.name}
              look={look}
              size={40}
            />
            {fx.sparkles &&
              TOAST_GLINTS.map((g, i) => (
                <Glint key={i} {...g} delay={g.delay + intro} color={accent} />
              ))}
          </span>
          <span className="min-w-0 flex-1">
            <span
              className="block text-[11px] leading-4 font-semibold"
              style={{ color: accent }}
            >
              {TIER_LABEL[title.tier]} 칭호 획득
            </span>
            <span className="block truncate text-[15px] leading-6 font-bold text-slate-900">
              {title.name}
            </span>
            {title.condition && (
              <span className="line-clamp-2 text-[12px] leading-4 font-normal text-slate-500">
                {title.condition}
              </span>
            )}
          </span>
          <svg
            viewBox="0 0 16 16"
            className="h-4 w-4 shrink-0 text-slate-300"
            aria-hidden
          >
            <path
              d="M6 3.5L10.5 8 6 12.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        {fx.shine && (
          <span
            className="title-shine pointer-events-none absolute inset-y-0 left-0 w-1/3"
            style={{
              background: `linear-gradient(90deg, transparent, ${accent}2e, transparent)`,
              animationDelay: `${350 + intro}ms`,
            }}
          />
        )}
      </Link>
    </>
  );
}

// ───────── 다이아·마스터: 화면 가운데 연출 ─────────

const REVEAL_DURATION = { diamond: 5200, special: 6800 } as const;

const REVEAL_GLINTS = [
  { x: 18, y: 30, size: 16, delay: 900 },
  { x: 190, y: 50, size: 12, delay: 1250 },
  { x: 175, y: 175, size: 18, delay: 1600 },
  { x: 30, y: 168, size: 11, delay: 1950 },
  { x: 108, y: 2, size: 10, delay: 2300 },
];

function TitleReveal({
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
  const master = title.tier === "special";
  const duration = REVEAL_DURATION[master ? "special" : "diamond"];
  const accent = master ? "#f5c542" : "#a78bfa";
  const armed = useArmed(1500);

  useEffect(() => {
    navigator.vibrate?.(master ? [40, 60, 40, 60, 120] : [40, 60, 90]);
    const leave = setTimeout(() => setLeaving(true), duration);
    const done = setTimeout(onDone, duration + 1000);
    return () => {
      clearTimeout(leave);
      clearTimeout(done);
    };
    // 연출 하나당 한 번만 돈다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Link
      href={href}
      onClick={(e) => {
        if (!armed) e.preventDefault();
        else onDone();
      }}
      data-leaving={leaving}
      role="status"
      className="title-reveal fixed inset-0 z-50 flex backdrop-blur-md flex-col items-center justify-center px-6 text-center"
      style={{
        background: master
          ? "radial-gradient(circle at 50% 42%, rgba(60,45,10,0.97), rgba(5,5,8,0.99) 65%)"
          : "radial-gradient(circle at 50% 42%, rgba(40,25,90,0.96), rgba(6,5,16,0.99) 65%)",
      }}
    >
      <div className="relative flex h-56 w-56 items-center justify-center">
        {/* 천천히 도는 빛줄기 */}
        <div
          className="title-rays pointer-events-none absolute inset-[-30%] rounded-full"
          style={{
            background: `repeating-conic-gradient(from 0deg, ${accent}3d 0deg 7deg, transparent 7deg 22deg)`,
            WebkitMaskImage:
              "radial-gradient(circle, #000 18%, transparent 68%)",
            maskImage: "radial-gradient(circle, #000 18%, transparent 68%)",
          }}
        />
        {/* 메달 뒤 은은한 빛 */}
        <div
          className="title-halo pointer-events-none absolute h-40 w-40 rounded-full"
          style={{
            background: `radial-gradient(circle, ${accent}88, transparent 70%)`,
          }}
        />
        {/* 퍼져 나가는 빛 고리 */}
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="title-ring-big pointer-events-none absolute h-32 w-32 rounded-full border-2"
            style={{
              borderColor: accent,
              animationDelay: `${650 + i * 450}ms`,
            }}
          />
        ))}
        <div className="title-emblem-rise relative">
          <TitleEmblem
            tier={title.tier}
            name={title.name}
            look={look}
            size={128}
          />
        </div>
        {REVEAL_GLINTS.map((g, i) => (
          <Glint key={i} {...g} color={master ? "#fff1a3" : "#ffffff"} />
        ))}
      </div>

      <p
        className="title-fade-up mt-4 text-[12px] font-semibold tracking-[0.3em] text-white/60"
        style={{ animationDelay: "1000ms" }}
      >
        {TIER_LABEL[title.tier]} 칭호
      </p>
      <p
        className="title-name-reveal mt-1 text-[28px] font-bold text-white"
        style={{ animationDelay: "1200ms", textShadow: `0 0 24px ${accent}aa` }}
      >
        {title.name}
      </p>
      {title.condition && (
        <p
          className="title-fade-up mt-2 max-w-[18rem] text-[13px] leading-5 text-white/55"
          style={{ animationDelay: "1700ms" }}
        >
          {title.condition}
        </p>
      )}
      <p
        className="title-fade-up mt-8 text-[11px] text-white/35"
        style={{ animationDelay: "2600ms" }}
      >
        눌러서 칭호 도감에서 보기
      </p>
    </Link>
  );
}
