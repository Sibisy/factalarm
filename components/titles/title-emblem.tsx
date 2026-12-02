import { useId } from "react";
import type { TitleTier } from "@/lib/titles/tiers";

// 등급 메달 (SVG). 등급이 오를수록 모양이 바뀐다.
// 브론즈 동그란 메달 → 실버 월계수 메달 → 골드 방패 → 플래티넘 날개 방패 → 다이아 보석 → 특별 왕관 → 관리자 문장

type Metal = { hi: string; mid: string; lo: string; edge: string; inner: [string, string]; icon: string };

const METAL: Record<"bronze" | "silver" | "gold" | "platinum", Metal> = {
  bronze: { hi: "#ffd2a8", mid: "#c98149", lo: "#7a4219", edge: "#5c300f", inner: ["#a9622e", "#e0a06a"], icon: "#fff1e2" },
  silver: { hi: "#ffffff", mid: "#c4ccd6", lo: "#7d8896", edge: "#5a6470", inner: ["#9aa5b2", "#e6ebf0"], icon: "#ffffff" },
  gold: { hi: "#fff6c2", mid: "#f5c03a", lo: "#a86b00", edge: "#7a4d00", inner: ["#d18f00", "#ffe07a"], icon: "#fffbe8" },
  platinum: { hi: "#f0fffd", mid: "#7fe0d6", lo: "#1d7f8f", edge: "#135e6b", inner: ["#2a95a5", "#a8efe8"], icon: "#ffffff" },
};

const STAR = "M32 22 L34.7 29.28 L42.46 29.6 L36.37 34.42 L38.47 41.9 L32 37.6 L25.53 41.9 L27.63 34.42 L21.54 29.6 L29.3 29.28 Z";
const SHIELD = "M32 6 L54 13 V31 C54 45 44 54 32 59 C20 54 10 45 10 31 V13 Z";
const SHIELD_IN = "M32 11.5 L49 17 V31 C49 42 41.5 49.3 32 53.4 C22.5 49.3 15 42 15 31 V17 Z";
const WING =
  "M17 24 C10 20 4 21 1 25 C5 25 8 26 10 27.5 C4 28 1.5 32 1 35 C5 33 9 33 12 34 C7 36 5 40 5 43 C9 40 13 39 16 39.5 Z";

function MetalDefs({ id, m }: { id: string; m: Metal }) {
  return (
    <defs>
      <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={m.hi} />
        <stop offset="0.45" stopColor={m.mid} />
        <stop offset="0.7" stopColor={m.lo} />
        <stop offset="1" stopColor={m.mid} />
      </linearGradient>
      <linearGradient id={`${id}-in`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={m.inner[0]} />
        <stop offset="1" stopColor={m.inner[1]} />
      </linearGradient>
      <linearGradient id={`${id}-icon`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="1" stopColor={m.icon} />
      </linearGradient>
    </defs>
  );
}

// 위쪽 반사광
function Gloss({ d }: { d: string }) {
  return <path d={d} fill="#ffffff" opacity="0.28" />;
}

function RoundMedal({ id, m, laurel }: { id: string; m: Metal; laurel?: boolean }) {
  const r = laurel ? 23 : 27;
  const leaves = laurel
    ? Array.from({ length: 6 }, (_, i) => {
        const deg = 112 + i * 21;
        const a = (deg * Math.PI) / 180;
        const x = 32 + 27.5 * Math.cos(a);
        const y = 32 + 27.5 * Math.sin(a);
        const rot = deg + 18;
        return { x, y, rot };
      })
    : [];
  return (
    <>
      {leaves.map((l, i) => (
        <g key={i}>
          <ellipse cx={l.x} cy={l.y} rx="2.3" ry="5" transform={`rotate(${l.rot} ${l.x} ${l.y})`} fill={`url(#${id}-rim)`} stroke={m.edge} strokeWidth="0.8" />
          <ellipse cx={64 - l.x} cy={l.y} rx="2.3" ry="5" transform={`rotate(${-l.rot} ${64 - l.x} ${l.y})`} fill={`url(#${id}-rim)`} stroke={m.edge} strokeWidth="0.8" />
        </g>
      ))}
      <circle cx="32" cy="32" r={r} fill={`url(#${id}-rim)`} stroke={m.edge} strokeWidth="1.5" />
      <circle cx="32" cy="32" r={r - 5.5} fill={`url(#${id}-in)`} stroke={m.edge} strokeOpacity="0.5" strokeWidth="1" />
      <circle cx="32" cy="32" r={r - 7.5} fill="none" stroke="#ffffff" strokeOpacity="0.25" strokeWidth="0.8" strokeDasharray="1.2 2" />
      <path d={STAR} transform={laurel ? "translate(32 32) scale(0.85) translate(-32 -32)" : undefined} fill={`url(#${id}-icon)`} stroke={m.edge} strokeWidth="1" strokeLinejoin="round" />
      <Gloss d={`M${32 - r + 3} 30 A${r - 3} ${r - 3} 0 0 1 ${32 + r - 3} 30 C ${32 + r - 10} 22 ${32 - r + 10} 22 ${32 - r + 3} 30 Z`} />
    </>
  );
}

function ShieldMedal({ id, m, wings }: { id: string; m: Metal; wings?: boolean }) {
  const t = wings ? "translate(32 34) scale(0.78) translate(-32 -32)" : undefined;
  return (
    <>
      {wings && (
        <>
          <path d={WING} fill={`url(#${id}-rim)`} stroke={m.edge} strokeWidth="1" strokeLinejoin="round" />
          <path d={WING} transform="translate(64 0) scale(-1 1)" fill={`url(#${id}-rim)`} stroke={m.edge} strokeWidth="1" strokeLinejoin="round" />
        </>
      )}
      <g transform={t}>
        <path d={SHIELD} fill={`url(#${id}-rim)`} stroke={m.edge} strokeWidth="1.6" strokeLinejoin="round" />
        <path d={SHIELD_IN} fill={`url(#${id}-in)`} stroke={m.edge} strokeOpacity="0.5" strokeWidth="1" strokeLinejoin="round" />
        <path d={STAR} transform="translate(0 -1.5)" fill={`url(#${id}-icon)`} stroke={m.edge} strokeWidth="1" strokeLinejoin="round" />
        <Gloss d="M15 17.5 L32 12 L49 17.5 V24 C40 21 24 21 15 24 Z" />
      </g>
    </>
  );
}

function DiamondGem({ id }: { id: string }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0" stopColor="#c4b5fd" stopOpacity="0.9" />
          <stop offset="1" stopColor="#c4b5fd" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-a`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e0f2fe" />
          <stop offset="1" stopColor="#a5b4fc" />
        </linearGradient>
        <linearGradient id={`${id}-b`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f5d0fe" />
          <stop offset="1" stopColor="#818cf8" />
        </linearGradient>
        <linearGradient id={`${id}-c`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7dd3fc" />
          <stop offset="1" stopColor="#6366f1" />
        </linearGradient>
        <linearGradient id={`${id}-d`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c084fc" />
          <stop offset="1" stopColor="#4338ca" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="31" fill={`url(#${id}-glow)`} />
      <g stroke="#3730a3" strokeWidth="0.9" strokeLinejoin="round">
        <path d="M8 25 L20 12 L26 25 Z" fill={`url(#${id}-b)`} />
        <path d="M20 12 H44 L38 25 H26 Z" fill={`url(#${id}-a)`} />
        <path d="M44 12 L56 25 H38 Z" fill={`url(#${id}-c)`} />
        <path d="M8 25 H26 L32 57 Z" fill={`url(#${id}-c)`} />
        <path d="M26 25 H38 L32 57 Z" fill={`url(#${id}-a)`} />
        <path d="M38 25 H56 L32 57 Z" fill={`url(#${id}-d)`} />
        <path d="M20 12 H44 L56 25 L32 57 L8 25 Z" fill="none" stroke="#312e81" strokeWidth="1.4" />
      </g>
      <path d="M23 14.5 L27 14.5 L24.5 20 Z" fill="#ffffff" opacity="0.8" />
      <path d="M50 8 L51.2 11 L54 12 L51.2 13 L50 16 L48.8 13 L46 12 L48.8 11 Z" fill="#ffffff" />
    </>
  );
}

function CrownMedal({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff3b0" />
          <stop offset="0.5" stopColor="#f5c542" />
          <stop offset="1" stopColor="#a8770a" />
        </linearGradient>
        <radialGradient id={`${id}-bg`} cx="0.5" cy="0.35">
          <stop offset="0" stopColor="#3a3226" />
          <stop offset="1" stopColor="#0b0c10" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="29" fill={`url(#${id}-bg)`} stroke={`url(#${id}-gold)`} strokeWidth="2.5" />
      <circle cx="32" cy="32" r="24.5" fill="none" stroke="#f5c542" strokeOpacity="0.35" strokeWidth="0.8" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * 30 * Math.PI) / 180;
        return <circle key={i} cx={32 + 27 * Math.cos(a)} cy={32 + 27 * Math.sin(a)} r="0.9" fill="#f5c542" opacity="0.8" />;
      })}
      <path
        d="M18 41 L15.5 23.5 L24.5 30.5 L32 18.5 L39.5 30.5 L48.5 23.5 L46 41 Z"
        fill={`url(#${id}-gold)`}
        stroke="#7a5200"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <rect x="17.5" y="42.5" width="29" height="4.5" rx="1.2" fill={`url(#${id}-gold)`} stroke="#7a5200" strokeWidth="1" />
      <circle cx="32" cy="34" r="2.6" fill="#e11d48" stroke="#7a5200" strokeWidth="0.8" />
      <circle cx="24" cy="36" r="1.6" fill="#38bdf8" />
      <circle cx="40" cy="36" r="1.6" fill="#38bdf8" />
      <circle cx="15.5" cy="22.5" r="1.8" fill="#fff3b0" />
      <circle cx="32" cy="17" r="2" fill="#fff3b0" />
      <circle cx="48.5" cy="22.5" r="1.8" fill="#fff3b0" />
    </>
  );
}

function AdminCrest({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-navy`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b5998" />
          <stop offset="1" stopColor="#0f1a33" />
        </linearGradient>
        <linearGradient id={`${id}-trim`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe9a3" />
          <stop offset="0.5" stopColor="#d4a531" />
          <stop offset="1" stopColor="#8a6410" />
        </linearGradient>
      </defs>
      <path d={SHIELD} fill={`url(#${id}-navy)`} stroke={`url(#${id}-trim)`} strokeWidth="2.6" strokeLinejoin="round" />
      <path d={SHIELD_IN} fill="none" stroke="#d4a531" strokeOpacity="0.55" strokeWidth="0.9" strokeLinejoin="round" />
      <path d="M32 17 V48 M18.5 29 H45.5" stroke="#d4a531" strokeOpacity="0.35" strokeWidth="1.2" />
      <path d="M24 31.5 L29.5 37 L41 25" fill="none" stroke="#ffffff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <Gloss d="M15 17.5 L32 12 L49 17.5 V23 C40 20 24 20 15 23 Z" />
    </>
  );
}

export function TitleEmblem({ tier, size = 40 }: { tier: TitleTier; size?: number }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={`tier-emblem-svg tier-emblem-svg-${tier} shrink-0`}
      aria-hidden
    >
      {(tier === "bronze" || tier === "silver" || tier === "gold" || tier === "platinum") && (
        <MetalDefs id={id} m={METAL[tier]} />
      )}
      {tier === "bronze" && <RoundMedal id={id} m={METAL.bronze} />}
      {tier === "silver" && <RoundMedal id={id} m={METAL.silver} laurel />}
      {tier === "gold" && <ShieldMedal id={id} m={METAL.gold} />}
      {tier === "platinum" && <ShieldMedal id={id} m={METAL.platinum} wings />}
      {tier === "diamond" && <DiamondGem id={id} />}
      {tier === "special" && <CrownMedal id={id} />}
      {tier === "admin" && <AdminCrest id={id} />}
    </svg>
  );
}
