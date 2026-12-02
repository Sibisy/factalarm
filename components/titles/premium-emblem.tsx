import { useId } from "react";
import type { TitleTier } from "@/lib/titles/tiers";

// 고급스러운 시안 세 가지 (같은 육각 보석 모양)
// - gloss(광택 보석): 깊은 색 + 면마다 은은한 그라데이션 + 가는 하이라이트, 얇은 테두리
// - rim(금속 테두리): 광택 보석을 얇은 금속 테두리 안에 넣는다 (브론즈 동, 실버 은, 골드 이상 금)
// - dark(다크 엠블럼): 어두운 육각 판 위에 광택 보석이 박힌다

export type PremiumVariant = "gloss" | "rim" | "dark";

const poly = (...ps: number[][]) => `M${ps.map((p) => p.join(" ")).join(" L")} Z`;
const OUT = poly([32, 5], [53, 15], [53, 37], [32, 59], [11, 37], [11, 15]);
const FACETS = {
  top: poly([11, 15], [32, 5], [53, 15], [42, 21], [22, 21]),
  table: poly([22, 21], [42, 21], [42, 37], [32, 45], [22, 37]),
  left: poly([11, 15], [22, 21], [22, 37], [11, 37]),
  right: poly([53, 15], [42, 21], [42, 37], [53, 37]),
  bottomLeft: poly([11, 37], [22, 37], [32, 45], [32, 59]),
  bottomRight: poly([53, 37], [42, 37], [32, 45], [32, 59]),
};

// [가장 밝은, 밝은, 어두운, 가장 어두운, 테두리] — 채도를 낮춘 깊은 색
type Tones = [string, string, string, string, string];
const TONES: Record<TitleTier, Tones> = {
  bronze: ["#f3d2b3", "#d9a07a", "#a8673f", "#6e3c1f", "#4a2712"],
  silver: ["#ffffff", "#e3e7ec", "#aeb6c1", "#77808c", "#4b535e"],
  gold: ["#fff4d2", "#efcb78", "#c69a3c", "#8a6420", "#5c4214"],
  platinum: ["#f1fbfa", "#bfe5e1", "#7db9b4", "#3f7f7b", "#24504d"],
  diamond: ["#f7f4ff", "#d3c9ff", "#9a86f0", "#5a43b8", "#33256f"],
  special: ["#5a5a60", "#2e2e34", "#18181c", "#0b0b0d", "#d4af37"],
  admin: ["#dce6ff", "#8fa9e8", "#4d6cc0", "#233f86", "#14275a"],
};

// 금속 테두리 색: [밝은, 어두운, 밝은]
const RIM: Record<TitleTier, [string, string, string]> = {
  bronze: ["#f0c9a4", "#8a5530", "#e2ad84"],
  silver: ["#ffffff", "#8e97a3", "#e8ecf1"],
  gold: ["#fff1c4", "#a77d2a", "#f2d27a"],
  platinum: ["#fff1c4", "#a77d2a", "#f2d27a"],
  diamond: ["#fff1c4", "#a77d2a", "#f2d27a"],
  special: ["#fff1c4", "#a77d2a", "#f2d27a"],
  admin: ["#fff1c4", "#a77d2a", "#f2d27a"],
};

function scale(s: number, cy = 32) {
  return `translate(32 ${cy}) scale(${s}) translate(-32 -${cy})`;
}

// 광택 보석 한 개
function GlossGem({ id, tier }: { id: string; tier: TitleTier }) {
  const [t0, t1, t2, t3, edge] = TONES[tier];
  const isMaster = tier === "special";
  const g = (name: string) => `url(#${id}-${name})`;
  return (
    <g strokeLinejoin="round">
      <defs>
        <linearGradient id={`${id}-top`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={t0} />
          <stop offset="1" stopColor={t1} />
        </linearGradient>
        <radialGradient id={`${id}-table`} cx="0.35" cy="0.25" r="0.9">
          <stop offset="0" stopColor={isMaster ? "#f3d27a" : t0} />
          <stop offset="1" stopColor={isMaster ? "#b8902a" : t1} />
        </radialGradient>
        <linearGradient id={`${id}-left`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={t0} />
          <stop offset="1" stopColor={t1} />
        </linearGradient>
        <linearGradient id={`${id}-right`} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={t3} />
          <stop offset="1" stopColor={edge} />
        </linearGradient>
        <linearGradient id={`${id}-bl`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={t2} />
          <stop offset="1" stopColor={t3} />
        </linearGradient>
        <linearGradient id={`${id}-br`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={edge} />
          <stop offset="1" stopColor="#000000" stopOpacity={isMaster ? 1 : 0.85} />
        </linearGradient>
        <radialGradient id={`${id}-shadow`}>
          <stop offset="0" stopColor="#000000" stopOpacity="0.28" />
          <stop offset="1" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="33" cy="58.5" rx="17" ry="3.6" fill={g("shadow")} />
      <path d={FACETS.top} fill={g("top")} />
      <path d={FACETS.table} fill={g("table")} />
      <path d={FACETS.left} fill={g("left")} />
      <path d={FACETS.right} fill={g("right")} />
      <path d={FACETS.bottomLeft} fill={g("bl")} />
      <path d={FACETS.bottomRight} fill={g("br")} />
      {/* 면 사이 가는 선 */}
      <g fill="none" stroke="#ffffff" strokeOpacity={isMaster ? 0.12 : 0.35} strokeWidth="0.6">
        <path d={FACETS.table} />
        <path d="M11 15 L22 21 M53 15 L42 21 M11 37 L22 37 M53 37 L42 37 M32 45 L32 59" />
      </g>
      {/* 위쪽 모서리 하이라이트 */}
      <path d="M13.5 15.2 L32 7.2 L50.5 15.2" fill="none" stroke="#ffffff" strokeOpacity={isMaster ? 0.35 : 0.75} strokeWidth="0.9" strokeLinecap="round" />
      <path d={OUT} fill="none" stroke={edge} strokeWidth="2" />
      {(tier === "diamond" || tier === "special") && (
        <path d="M27 24 L27.9 26.6 L30.5 27.5 L27.9 28.4 L27 31 L26.1 28.4 L23.5 27.5 L26.1 26.6 Z" fill="#ffffff" opacity="0.9" />
      )}
    </g>
  );
}

function AdminPips({ rank }: { rank: 1 | 2 | 3 }) {
  const xs = rank === 3 ? [24, 32, 40] : rank === 2 ? [28, 36] : [32];
  return (
    <>
      {xs.map((x) => (
        <path key={x} d={poly([x, 1.5], [x + 2.6, 4.5], [x, 7.5], [x - 2.6, 4.5])} fill="#e9c46a" stroke="#8a6420" strokeWidth="0.7" />
      ))}
    </>
  );
}

export function PremiumEmblem({
  tier,
  variant,
  adminRank,
}: {
  tier: TitleTier;
  variant: PremiumVariant;
  adminRank?: 1 | 2 | 3;
}) {
  const id = useId().replace(/:/g, "");
  const admin = tier === "admin";
  const body = (() => {
    if (variant === "gloss") {
      return <GlossGem id={id} tier={tier} />;
    }
    if (variant === "rim") {
      const [r0, r1, r2] = RIM[tier];
      return (
        <>
          <defs>
            <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor={r0} />
              <stop offset="0.55" stopColor={r1} />
              <stop offset="1" stopColor={r2} />
            </linearGradient>
          </defs>
          <path d={OUT} fill="none" stroke="#3a2c12" strokeOpacity="0.55" strokeWidth="8.4" strokeLinejoin="round" />
          <path d={OUT} fill="none" stroke={`url(#${id}-rim)`} strokeWidth="6.6" strokeLinejoin="round" />
          <path d={OUT} transform={scale(0.885)} fill="none" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="0.7" strokeLinejoin="round" />
          <g transform={scale(0.8)}>
            <GlossGem id={`${id}g`} tier={tier} />
          </g>
        </>
      );
    }
    // dark
    const [, , t2] = TONES[tier];
    return (
      <>
        <defs>
          <linearGradient id={`${id}-plate`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2a2d36" />
            <stop offset="1" stopColor="#0f1116" />
          </linearGradient>
        </defs>
        <path d={OUT} transform={scale(1.06)} fill={`url(#${id}-plate)`} stroke={tier === "special" ? "#d4af37" : t2} strokeWidth="1.3" strokeLinejoin="round" />
        <path d={OUT} transform={scale(0.95)} fill="none" stroke={tier === "special" ? "#d4af37" : t2} strokeOpacity="0.35" strokeWidth="0.7" strokeLinejoin="round" />
        <g transform={scale(0.66)}>
          <GlossGem id={`${id}g`} tier={tier} />
        </g>
      </>
    );
  })();

  if (!admin) return body;
  return (
    <>
      <g transform="translate(32 36) scale(0.84) translate(-32 -32)">{body}</g>
      <AdminPips rank={adminRank ?? 3} />
    </>
  );
}
