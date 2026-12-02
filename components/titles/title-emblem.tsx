import type { TitleTier } from "@/lib/titles/tiers";

// 등급 메달 (SVG). 두 가지 시안:
// - facet(크리스탈): 각진 수정. 등급이 오를수록 날이 하나씩 붙는다. 광택 없이 면 색만.
// - sticker(스티커): 두꺼운 외곽선 + 평평한 색 + 가운데 팩트 체크.
// 관리자는 둘 다 계급장 갈매기 수로 단계를 보여준다 (최고 3, 일반 2, 서브 1).

export type EmblemLook = "facet" | "sticker";

export function adminRank(name?: string): 1 | 2 | 3 {
  if (name?.startsWith("일반")) return 2;
  if (name?.startsWith("서브")) return 1;
  return 3;
}

type Tier = Exclude<TitleTier, "admin">;
const TIERS: Tier[] = ["bronze", "silver", "gold", "platinum", "diamond", "special"];

// 면 색: [가장 밝은, 밝은, 어두운, 가장 어두운]
const FACET: Record<Tier, [string, string, string, string]> = {
  bronze: ["#f2b88a", "#d98d55", "#b46a36", "#8a4c22"],
  silver: ["#ffffff", "#dfe5ec", "#b3bdc9", "#8995a3"],
  gold: ["#fff0a6", "#ffd23f", "#e8a800", "#b98200"],
  platinum: ["#d8fffa", "#6fe3d6", "#25b0b3", "#167f8c"],
  diamond: ["#e9e2ff", "#b49cff", "#7c5cff", "#5236d6"],
  special: ["#3a3a3a", "#262626", "#161616", "#0a0a0a"],
};
const GOLD_FACET = ["#fff0a6", "#f5c542", "#d6a21c", "#a87a06"];

const poly = (...ps: number[][]) => `M${ps.map((p) => p.join(" ")).join(" L")} Z`;
const T = [32, 6], R = [48, 30], B = [32, 58], L = [16, 30], C = [32, 30];

function Kite({ c, edge }: { c: string[]; edge?: string }) {
  return (
    <g stroke={edge} strokeWidth={edge ? 1.6 : 0} strokeLinejoin="round">
      <path d={poly(T, L, C)} fill={c[0]} />
      <path d={poly(T, R, C)} fill={c[1]} />
      <path d={poly(L, B, C)} fill={c[2]} />
      <path d={poly(R, B, C)} fill={c[3]} />
    </g>
  );
}

// 수정 묶음: 뒤쪽 수정들이 아래 한 점에서 부채꼴로 위로 솟는다
const PIVOT = "32 54";
// [회전 각도, 크기] (양쪽 대칭으로 그린다)
const CLUSTER: Record<Tier, [number, number][]> = {
  bronze: [],
  silver: [[36, 0.74]],
  gold: [[30, 0.8], [58, 0.56]],
  platinum: [[30, 0.8], [58, 0.56]],
  diamond: [[26, 0.82], [48, 0.66], [70, 0.48]],
  special: [[26, 0.82], [48, 0.66], [70, 0.48]],
};

function Shard({ c, edge, rot, scale }: { c: string[]; edge: string; rot: number; scale: number }) {
  return (
    <g transform={`translate(${PIVOT}) rotate(${rot}) scale(${scale}) translate(-32 -54)`}>
      <Kite c={c} edge={edge} />
    </g>
  );
}

function CrystalCluster({ c, back, edge, pairs, highlight, sparkle }: {
  c: string[];
  back: string[];
  edge: string;
  pairs: [number, number][];
  highlight: number;
  sparkle: boolean;
}) {
  // 바깥쪽 수정부터 그려서 안쪽이 앞에 오게 한다
  const order = [...pairs].reverse();
  return (
    <>
      {order.map(([rot, sc]) => (
        <g key={rot}>
          <Shard c={back} edge={edge} rot={-rot} scale={sc} />
          <Shard c={back} edge={edge} rot={rot} scale={sc} />
        </g>
      ))}
      <g transform={`translate(${PIVOT}) scale(0.86) translate(-32 -54)`}>
        <Kite c={c} edge={edge} />
        <path d="M30.5 10 L19.5 28" stroke="#ffffff" strokeOpacity={highlight} strokeWidth="1.6" strokeLinecap="round" />
        {sparkle && <path d="M24 13 L25 16 L28 17 L25 18 L24 21 L23 18 L20 17 L23 16 Z" fill="#ffffff" opacity="0.95" />}
      </g>
    </>
  );
}

function FacetEmblem({ tier }: { tier: Tier }) {
  const c = FACET[tier];
  const special = tier === "special";
  const rank = TIERS.indexOf(tier);
  const edge = special ? "#f5c542" : c[3];
  // 뒤쪽 수정은 한 톤 어둡게 (초월은 금색)
  const back = special ? GOLD_FACET : [c[1], c[2], c[3], c[3]];
  return (
    <>
      {rank >= 3 && (
        <circle
          cx="32"
          cy="34"
          r="27"
          fill="none"
          stroke={special ? "#f5c542" : c[2]}
          strokeWidth="1.6"
          strokeDasharray={rank >= 4 && !special ? "3 3" : undefined}
        />
      )}
      <g transform={rank === 0 ? "translate(32 32) scale(1.05) translate(-32 -32)" : undefined}>
        <CrystalCluster
          c={c}
          back={back}
          edge={edge}
          pairs={CLUSTER[tier]}
          highlight={special ? 0.35 : 0.75}
          sparkle={rank >= 3}
        />
        {tier === "diamond" && (
          <g transform={`translate(${PIVOT}) scale(0.86) translate(-32 -54)`}>
            <path d={poly([32, 6], [26, 18], [32, 30])} fill="#7ee0ff" opacity="0.7" />
          </g>
        )}
        {special && (
          <g transform={`translate(${PIVOT}) scale(0.86) translate(-32 -54)`}>
            <path d={poly([32, 16], [27, 30], [32, 44], [37, 30])} fill="#f5c542" />
          </g>
        )}
      </g>
    </>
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
// 크리스탈 관리자: 남색 수정 + 금 테두리, 위에 작은 금 보석 개수로 단계
const ADMIN_FACET = ["#4a68b0", "#2f4a8c", "#1d3166", "#122147"];
function AdminFacet({ rank }: { rank: 1 | 2 | 3 }) {
  const gold = "#f5c542";
  const xs = rank === 3 ? [22, 32, 42] : rank === 2 ? [27, 37] : [32];
  return (
    <>
      <g transform="translate(32 40) scale(0.86) translate(-32 -40)">
        <CrystalCluster c={ADMIN_FACET} back={GOLD_FACET} edge={gold} pairs={[[36, 0.74]]} highlight={0.4} sparkle={false} />
        <g transform="translate(32 54) scale(0.86) translate(-32 -54)">
          <path d={poly([32, 18], [28, 30], [32, 42], [36, 30])} fill={gold} opacity="0.9" />
        </g>
      </g>
      {xs.map((x) => (
        <path key={x} d={poly([x, 1.5], [x + 3.6, 6], [x, 10.5], [x - 3.6, 6])} fill={gold} stroke="#8a6410" strokeWidth="0.8" />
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
