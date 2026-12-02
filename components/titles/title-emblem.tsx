import type { TitleTier } from "@/lib/titles/tiers";
import { PremiumEmblem } from "./premium-emblem";

// 등급 메달 (SVG). 두 가지 시안:
// - facet(보석): 모든 등급이 같은 육각 보석. 등급은 색으로 구분하고 장식은 거의 없다.
//   플래티넘부터 테두리가 두 줄, 다이아는 반짝임 하나, 마스터은 검정+금.
// - sticker(스티커): 두꺼운 외곽선 + 평평한 색 + 가운데 팩트 체크.
// 관리자는 남색 보석 + 금 테두리, 위 금 점 개수로 단계 (최고 3, 일반 2, 서브 1).

// gloss, rim, dark는 고급 시안 (premium-emblem.tsx)
export type EmblemLook = "facet" | "sticker" | "gloss" | "rim" | "dark";

export function adminRank(name?: string): 1 | 2 | 3 {
  if (name?.startsWith("일반")) return 2;
  if (name?.startsWith("서브")) return 1;
  return 3;
}

type Tier = Exclude<TitleTier, "admin">;

const poly = (...ps: number[][]) => `M${ps.map((p) => p.join(" ")).join(" L")} Z`;

// 보석 모양
const OUT = poly([32, 5], [53, 15], [53, 37], [32, 59], [11, 37], [11, 15]);
const FACETS = {
  top: poly([11, 15], [32, 5], [53, 15], [42, 21], [22, 21]),
  table: poly([22, 21], [42, 21], [42, 37], [32, 45], [22, 37]),
  left: poly([11, 15], [22, 21], [22, 37], [11, 37]),
  right: poly([53, 15], [42, 21], [42, 37], [53, 37]),
  bottomLeft: poly([11, 37], [22, 37], [32, 45], [32, 59]),
  bottomRight: poly([53, 37], [42, 37], [32, 45], [32, 59]),
};

type GemColors = {
  top: string;
  table: string;
  left: string;
  right: string;
  bottomLeft: string;
  bottomRight: string;
  outline: string;
};

const GEM: Record<Tier | "admin", GemColors> = {
  bronze: { top: "#f6c9a0", table: "#e3a06b", left: "#cf8650", right: "#a9632f", bottomLeft: "#b86f39", bottomRight: "#8a4c22", outline: "#6e3a14" },
  silver: { top: "#ffffff", table: "#eef1f5", left: "#d3dae2", right: "#a9b3bf", bottomLeft: "#bcc5cf", bottomRight: "#8d98a6", outline: "#6b7684" },
  gold: { top: "#fff3b0", table: "#ffd84d", left: "#f2b705", right: "#c98a00", bottomLeft: "#dda000", bottomRight: "#a87300", outline: "#8a5d00" },
  platinum: { top: "#e3fffb", table: "#8ef0e5", left: "#46cfc6", right: "#1d9aa0", bottomLeft: "#2bb3b3", bottomRight: "#137a82", outline: "#0f5f66" },
  diamond: { top: "#f1ecff", table: "#c9b8ff", left: "#9b80ff", right: "#6a48e8", bottomLeft: "#8466f5", bottomRight: "#4f30c4", outline: "#3a2399" },
  special: { top: "#4a4a4a", table: "#f5c542", left: "#2c2c2c", right: "#151515", bottomLeft: "#222222", bottomRight: "#0a0a0a", outline: "#f5c542" },
  admin: { top: "#5a78c0", table: "#3f5ea6", left: "#2f4a8c", right: "#1d3166", bottomLeft: "#26407a", bottomRight: "#122147", outline: "#f5c542" },
};

function Gem({ c, double, sparkle }: { c: GemColors; double?: boolean; sparkle?: boolean }) {
  return (
    <g strokeLinejoin="round">
      {double && (
        <>
          <path d={OUT} fill="none" stroke={c.outline} strokeWidth="10" />
          <path d={OUT} fill="none" stroke="#ffffff" strokeWidth="5.5" />
        </>
      )}
      {(Object.keys(FACETS) as (keyof typeof FACETS)[]).map((k) => (
        <path key={k} d={FACETS[k]} fill={c[k]} />
      ))}
      <path d={OUT} fill="none" stroke={c.outline} strokeWidth="3.6" />
      {sparkle && <path d="M19 8 L20.4 11.6 L24 13 L20.4 14.4 L19 18 L17.6 14.4 L14 13 L17.6 11.6 Z" fill="#ffffff" />}
    </g>
  );
}

function FacetEmblem({ tier }: { tier: Tier }) {
  const double = tier === "platinum" || tier === "diamond" || tier === "special";
  return (
    <g transform={double ? "translate(32 32) scale(0.9) translate(-32 -32)" : undefined}>
      <Gem c={GEM[tier]} double={double} sparkle={tier === "diamond"} />
    </g>
  );
}

// ───────── 스티커 ─────────
const INK = "#1f2430";
const STICKER: Record<Tier, { base: string; light: string; dark: string }> = {
  bronze: { base: "#e0915a", light: "#f2b88a", dark: "#b46a36" },
  silver: { base: "#cfd7e0", light: "#f2f5f8", dark: "#9aa6b4" },
  gold: { base: "#ffc93c", light: "#ffe58a", dark: "#e09b00" },
  platinum: { base: "#4fd2c6", light: "#9ff0e8", dark: "#1f9ea5" },
  diamond: { base: "#a78bfa", light: "#d6c9ff", dark: "#7048e8" },
  special: { base: "#ffc93c", light: "#ffe58a", dark: "#e09b00" },
};

function CheckInk({ y = 0, s = 1 }: { y?: number; s?: number }) {
  const t = `translate(32 ${32 + y}) scale(${s}) translate(-32 -32)`;
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M24 32 L30 38 L41 26" transform={t} stroke={INK} strokeWidth="9" />
      <path d="M24 32 L30 38 L41 26" transform={t} stroke="#ffffff" strokeWidth="4.5" />
    </g>
  );
}

const SHIELD = "M32 7 L52 14 V31 C52 44 43 52.5 32 57 C21 52.5 12 44 12 31 V14 Z";
const SHIELD_RIGHT = "M32 7 L52 14 V31 C52 44 43 52.5 32 57 Z";

function StickerEmblem({ tier }: { tier: Tier }) {
  const k = STICKER[tier];
  const W = 3;
  if (tier === "bronze" || tier === "silver") {
    const silver = tier === "silver";
    const cy = silver ? 28 : 32;
    const r = silver ? 21 : 25;
    return (
      <>
        {silver && (
          <g stroke={INK} strokeWidth={W} strokeLinejoin="round">
            <path d="M22 40 L16 61 L23 57 L28 62 L32 44 Z" fill="#5b8def" />
            <path d="M42 40 L48 61 L41 57 L36 62 L32 44 Z" fill="#3f6fd1" />
          </g>
        )}
        <circle cx="32" cy={cy} r={r} fill={k.base} />
        <path d={`M${32 + r} ${cy} A${r} ${r} 0 0 1 ${32 - r} ${cy} A${r} ${r * 0.75} 0 0 0 ${32 + r} ${cy} Z`} fill={k.dark} />
        <circle cx="32" cy={cy} r={r} fill="none" stroke={INK} strokeWidth={W} />
        <circle cx="32" cy={cy} r={r - 7} fill={k.light} stroke={INK} strokeWidth="2" />
        <CheckInk y={cy - 32} s={silver ? 0.8 : 0.95} />
      </>
    );
  }
  if (tier === "gold" || tier === "platinum") {
    return (
      <>
        {tier === "platinum" && (
          <g stroke={INK} strokeWidth="2.5" strokeLinejoin="round" fill={k.light}>
            {[
              "M16 20 C9 15 3 16 1 20 C1 30 6 40 16 44 C11 40 10 36 11 34 C7 33 5 30 5 27 C9 28 12 28 14 27 C9 25 8 23 8 21 C11 21 14 21 16 22 Z",
            ].map((d) => (
              <g key={d}>
                <path d={d} />
                <path d={d} transform="translate(64 0) scale(-1 1)" />
              </g>
            ))}
          </g>
        )}
        <g transform={tier === "platinum" ? "translate(32 33) scale(0.8) translate(-32 -32)" : undefined}>
          <path d={SHIELD} fill={k.base} />
          <path d={SHIELD_RIGHT} fill={k.dark} />
          <path d={SHIELD} fill="none" stroke={INK} strokeWidth={W} strokeLinejoin="round" />
          <CheckInk />
        </g>
      </>
    );
  }
  if (tier === "diamond") {
    const gem = "M18 12 H46 L57 25 L32 57 L7 25 Z";
    return (
      <g stroke={INK} strokeWidth="2.2" strokeLinejoin="round">
        <path d={gem} fill={k.base} stroke="none" />
        <path d="M24 12 H40 L36 25 H28 Z" fill={k.light} />
        <path d="M36 25 H57 L32 57 Z" fill={k.dark} />
        <path d="M7 25 H28 L32 57 Z" fill="#8f6ff7" />
        <path d={gem} fill="none" strokeWidth={W} />
        <path d="M50 3 L51.6 7.4 L56 9 L51.6 10.6 L50 15 L48.4 10.6 L44 9 L48.4 7.4 Z" fill="#ffffff" strokeWidth="1.6" />
      </g>
    );
  }
  // 마스터: 왕관
  const crown = "M14 44 L11 20 L23 30 L32 14 L41 30 L53 20 L50 44 Z";
  return (
    <g stroke={INK} strokeWidth={W} strokeLinejoin="round">
      <circle cx="32" cy="32" r="29" fill="#1b1d24" />
      <path d={crown} fill={k.base} stroke="none" />
      <path d="M32 14 L41 30 L53 20 L50 44 H32 Z" fill={k.dark} stroke="none" />
      <path d={crown} fill="none" />
      <rect x="13" y="44" width="38" height="6" rx="1.5" fill={k.base} />
      <circle cx="32" cy="34" r="3.2" fill="#ef4444" strokeWidth="2" />
    </g>
  );
}

// ───────── 관리자 (두 시안 공통, 외곽선만 다름) ─────────
// 보석 관리자: 남색 보석 + 금 테두리, 위 금 점 개수로 단계
function AdminFacet({ rank }: { rank: 1 | 2 | 3 }) {
  const xs = rank === 3 ? [23, 32, 41] : rank === 2 ? [27.5, 36.5] : [32];
  return (
    <>
      <g transform="translate(32 36) scale(0.84) translate(-32 -32)">
        <Gem c={GEM.admin} />
      </g>
      {xs.map((x) => (
        <circle key={x} cx={x} cy="4.5" r="3" fill="#f5c542" stroke="#8a6410" strokeWidth="1" />
      ))}
    </>
  );
}

function AdminEmblem({ rank, look }: { rank: 1 | 2 | 3; look: EmblemLook }) {
  if (look === "facet") return <AdminFacet rank={rank} />;
  const sticker = true;
  const ys = rank === 3 ? [18, 27, 36] : rank === 2 ? [22, 31] : [27];
  return (
    <>
      <path d={SHIELD} fill="#2a4178" />
      <path d={SHIELD_RIGHT} fill="#1a2a55" />
      <path d={SHIELD} fill="none" stroke={sticker ? INK : "#c9a227"} strokeWidth={sticker ? 3 : 2} strokeLinejoin="round" />
      {ys.map((y) => (
        <path
          key={y}
          d={`M21 ${y + 7} L32 ${y} L43 ${y + 7}`}
          fill="none"
          stroke="#f5c542"
          strokeWidth="4.2"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
      ))}
    </>
  );
}

export function TitleEmblem({
  tier,
  size = 40,
  look = "facet",
  name,
}: {
  tier: TitleTier;
  size?: number;
  look?: EmblemLook;
  name?: string;
}) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className="shrink-0" aria-hidden>
      {look === "gloss" || look === "rim" || look === "dark" ? (
        <PremiumEmblem tier={tier} variant={look} adminRank={adminRank(name)} />
      ) : tier === "admin" ? (
        <AdminEmblem rank={adminRank(name)} look={look} />
      ) : look === "sticker" ? (
        <StickerEmblem tier={tier} />
      ) : (
        <FacetEmblem tier={tier} />
      )}
    </svg>
  );
}
