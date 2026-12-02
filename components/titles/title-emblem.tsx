import { useId } from "react";
import type { TitleTier } from "@/lib/titles/tiers";

// 등급 메달 (SVG). 두 가지 시안:
// - facet(보석 틀): 은색 금속 틀 안에 등급 색 보석이 박혀 있다. 등급이 오를수록 틀 모양이 복잡해진다.
//   브론즈 방패 → 실버 마름모 → 골드 오각 방패 → 플래티넘 팔각 → 다이아 별 팔각 → 초월 사방 별(검정+금)
//   모서리는 둥글게, 틀 위에 비스듬한 빛 띠 하나.
// - sticker(스티커): 두꺼운 외곽선 + 평평한 색 + 가운데 팩트 체크.
// 관리자는 동그란 틀 + 남색 보석, 위 금 점 개수로 단계 (최고 3, 일반 2, 서브 1).

export type EmblemLook = "facet" | "sticker";

export function adminRank(name?: string): 1 | 2 | 3 {
  if (name?.startsWith("일반")) return 2;
  if (name?.startsWith("서브")) return 1;
  return 3;
}

type Tier = Exclude<TitleTier, "admin">;

const poly = (...ps: number[][]) => `M${ps.map((p) => p.join(" ")).join(" L")} Z`;

function star(points: number, outer: number, inner: number, rotate = 0) {
  const ps: number[][] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = ((rotate + (i * 180) / points - 90) * Math.PI) / 180;
    ps.push([+(32 + r * Math.cos(a)).toFixed(2), +(32 + r * Math.sin(a)).toFixed(2)]);
  }
  return poly(...ps);
}

const FRAME: Record<Tier | "admin", string> = {
  bronze: "M13 10 H51 V33 C51 45 42 54 32 58 C22 54 13 45 13 33 Z",
  silver: poly([32, 4], [60, 32], [32, 60], [4, 32]),
  gold: poly([32, 4], [57, 15], [53, 44], [32, 59], [11, 44], [7, 15]),
  platinum: poly([21, 4], [43, 4], [60, 21], [60, 43], [43, 60], [21, 60], [4, 43], [4, 21]),
  diamond: star(8, 30, 24.5, 22.5),
  special: star(4, 31, 15),
  admin: "M32 4 A28 28 0 1 1 31.99 4 Z",
};

// 보석 면 색: [왼쪽 위(밝음), 오른쪽 위, 왼쪽 아래, 오른쪽 아래(어두움)]
const GEM: Record<Tier | "admin", [string, string, string, string]> = {
  bronze: ["#f6c08f", "#d98a4e", "#b0632b", "#7f4319"],
  silver: ["#ffffff", "#e3e8ee", "#b9c2cd", "#8a95a3"],
  gold: ["#fff1a3", "#ffd23f", "#e3a500", "#a87300"],
  platinum: ["#d6fff9", "#5fe0d2", "#1fa9ad", "#127079"],
  diamond: ["#efe9ff", "#b79dff", "#7c5cff", "#4b2fc0"],
  special: ["#fff1a3", "#f5c542", "#d19a12", "#8a6410"],
  admin: ["#9db4ec", "#5a78c0", "#2f4a8c", "#1a2c5c"],
};

const METAL = { base: "#c6ccd4", light: "#eceff3", edge: "#8a929d", hole: "#2b3038" };
const OBSIDIAN = { base: "#2a2a30", light: "#45454e", edge: "#f5c542", hole: "#121216" };

// 보석 크기: 틀마다 안쪽 여유가 달라서 따로 둔다
const GEM_SIZE: Record<Tier | "admin", number> = {
  bronze: 11,
  silver: 11,
  gold: 11.5,
  platinum: 13,
  diamond: 12,
  special: 9.5,
  admin: 12,
};

function scaled(d: string, s: number, cy = 32) {
  return { d, transform: `translate(32 ${cy}) scale(${s}) translate(-32 -${cy})` };
}

function Badge({ kind }: { kind: Tier | "admin" }) {
  const clip = useId().replace(/:/g, "");
  const m = kind === "special" ? OBSIDIAN : METAL;
  const frame = FRAME[kind];
  const g = GEM[kind];
  const cy = kind === "bronze" ? 31 : 32;
  const r = GEM_SIZE[kind];
  const top = [32, cy - r], right = [32 + r, cy], bottom = [32, cy + r], left = [32 - r, cy], mid = [32, cy];
  return (
    <>
      <defs>
        <clipPath id={clip}>
          <path d={frame} />
        </clipPath>
      </defs>
      {/* 금속 틀: 테두리 → 밝은 면 → 빛 띠 */}
      <path d={frame} fill={m.base} stroke={m.edge} strokeWidth="2.6" strokeLinejoin="round" />
      <path {...scaled(frame, 0.86, cy)} fill={m.light} />
      <g clipPath={`url(#${clip})`}>
        <path d="M-4 30 L30 -4 L44 -4 L-4 44 Z" fill="#ffffff" opacity={kind === "special" ? 0.08 : 0.45} />
      </g>
      {/* 보석이 박힌 홈 */}
      <path {...scaled(frame, 0.6, cy)} fill={m.hole} stroke={m.edge} strokeWidth="1.2" strokeLinejoin="round" />
      {/* 보석 */}
      <path d={poly(top, mid, left)} fill={g[0]} />
      <path d={poly(top, right, mid)} fill={g[1]} />
      <path d={poly(left, mid, bottom)} fill={g[2]} />
      <path d={poly(mid, right, bottom)} fill={g[3]} />
      <path d={`M32 ${cy - 4} L33 ${cy - 1} L36 ${cy} L33 ${cy + 1} L32 ${cy + 4} L31 ${cy + 1} L28 ${cy} L31 ${cy - 1} Z`} fill="#ffffff" opacity="0.9" />
    </>
  );
}

function FacetEmblem({ tier }: { tier: Tier }) {
  return <Badge kind={tier} />;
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
  // 초월: 왕관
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
// 관리자: 동그란 틀 + 남색 보석, 위 금 점 개수로 단계
function AdminFacet({ rank }: { rank: 1 | 2 | 3 }) {
  const xs = rank === 3 ? [23, 32, 41] : rank === 2 ? [27.5, 36.5] : [32];
  return (
    <>
      <g transform="translate(32 36) scale(0.86) translate(-32 -32)">
        <Badge kind="admin" />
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
      {tier === "admin" ? (
        <AdminEmblem rank={adminRank(name)} look={look} />
      ) : look === "sticker" ? (
        <StickerEmblem tier={tier} />
      ) : (
        <FacetEmblem tier={tier} />
      )}
    </svg>
  );
}
