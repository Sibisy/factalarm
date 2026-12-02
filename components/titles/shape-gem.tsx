import type { TitleTier } from "@/lib/titles/tiers";
import { GEM, type GemColors } from "./title-emblem";

// 위아래·좌우가 모두 대칭인 보석 모양 시안 (정육각형, 팔각형, 마름모, 둥근 브릴리언트)
// 가운데 평평한 면(테이블) 둘레로 면을 나누고, 빛은 왼쪽 위에서 온다 (지금 보석과 같은 방향).

export type GemShape = "hexagon" | "octagon" | "rhombus" | "round";

export const GEM_SHAPES: { value: GemShape; label: string }[] = [
  { value: "hexagon", label: "정육각형" },
  { value: "octagon", label: "팔각형" },
  { value: "rhombus", label: "마름모" },
  { value: "round", label: "둥근 보석" },
];

const SHAPE: Record<GemShape, { n: number; start: number; sx: number; inner: number }> = {
  hexagon: { n: 6, start: -90, sx: 1, inner: 0.5 },
  octagon: { n: 8, start: -90 + 22.5, sx: 1, inner: 0.52 },
  rhombus: { n: 4, start: -90, sx: 0.78, inner: 0.44 },
  round: { n: 12, start: -90 + 15, sx: 1, inner: 0.55 },
};

// 마스터(블랙 오팔): 면마다 어두운 색이 돌아가며 비친다
const OPAL = ["#4a5572", "#3a2c5a", "#2a1f45", "#123638", "#0a181b", "#1b2a4a", "#33275a", "#163f3f"];

function hexToRgb(hex: string): [number, number, number] {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const c = (x: number, y: number) => Math.round(x + (y - x) * t).toString(16).padStart(2, "0");
  return `#${c(r1, r2)}${c(g1, g2)}${c(b1, b2)}`;
}

// 빛을 받는 쪽(0)에서 반대쪽(1)으로 갈수록: 밝은 → 중간 → 진한
function shade(c: GemColors, t: number): string {
  return t < 0.5 ? mix(c.top, c.left, t / 0.5) : mix(c.left, c.bottomRight, (t - 0.5) / 0.5);
}

export function ShapeGem({ tier, shape, size = 48 }: { tier: TitleTier; shape: GemShape; size?: number }) {
  const c = GEM[tier];
  const { n, start, sx, inner } = SHAPE[shape];
  const R = 27;
  const point = (i: number, r: number): [number, number] => {
    const a = ((start + (i * 360) / n) * Math.PI) / 180;
    return [+(32 + r * Math.cos(a) * sx).toFixed(2), +(32 + r * Math.sin(a)).toFixed(2)];
  };
  const outer = Array.from({ length: n }, (_, i) => point(i, R));
  const table = Array.from({ length: n }, (_, i) => point(i, R * inner));
  const path = (ps: [number, number][]) => `M${ps.map((p) => p.join(" ")).join(" L")} Z`;

  const facets = outer.map((p, i) => {
    const j = (i + 1) % n;
    // 빛은 왼쪽 위에서 온다: 면이 왼쪽 위를 볼수록 밝고, 오른쪽 아래를 볼수록 진하다
    const midAngle = ((start + ((i + 0.5) * 360) / n + 90 + 45) * Math.PI) / 180;
    const t = (1 - Math.cos(midAngle)) / 2;
    // 마스터는 빛 방향 명암 위에 오팔 색을 은은하게 섞는다
    const fill = tier === "special" ? mix(OPAL[i % OPAL.length], "#050507", t * 0.6) : shade(c, t);
    return { d: path([p, outer[j], table[j], table[i]]), fill };
  });

  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className="shrink-0" aria-hidden>
      <g strokeLinejoin="round">
        {facets.map((f, i) => (
          <path key={i} d={f.d} fill={f.fill} />
        ))}
        <path d={path(table)} fill={c.table} />
        <path d={path(table)} fill="none" stroke={c.tableLine ?? "#ffffff"} strokeOpacity={c.tableLine ? 1 : 0.35} strokeWidth={c.tableLine ? 1 : 0.8} />
        {c.tableLine && (
          <path d="M22 13 L23 15.6 L25.6 16.5 L23 17.4 L22 20 L21 17.4 L18.4 16.5 L21 15.6 Z" fill="#e8cf8a" opacity="0.85" />
        )}
        <path d={path(outer)} fill="none" stroke={c.outline} strokeWidth="3.4" />
      </g>
    </svg>
  );
}
