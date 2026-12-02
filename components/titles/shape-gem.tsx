import type { TitleTier } from "@/lib/titles/tiers";
import { GEM, type GemColors } from "./gem-colors";

// 위아래·좌우가 모두 대칭인 보석 모양 시안 (정육각형, 팔각형, 마름모, 둥근 브릴리언트)
// 가운데 평평한 면(테이블) 둘레로 면을 나누고, 빛은 왼쪽 위에서 온다 (지금 보석과 같은 방향).

export type GemShape = "hexagon" | "octagon" | "rhombus" | "round";

export const GEM_SHAPES: { value: GemShape; label: string }[] = [
  { value: "hexagon", label: "정육각형" },
  { value: "octagon", label: "팔각형" },
  { value: "rhombus", label: "마름모" },
  { value: "round", label: "둥근 보석" },
];

const SHAPE: Record<
  GemShape,
  { n: number; start: number; sx: number; inner: number }
> = {
  hexagon: { n: 6, start: -90, sx: 1, inner: 0.5 },
  octagon: { n: 8, start: -90 + 22.5, sx: 1, inner: 0.52 },
  rhombus: { n: 4, start: -90, sx: 0.78, inner: 0.44 },
  round: { n: 12, start: -90 + 15, sx: 1, inner: 0.55 },
};

// 마스터(새벽하늘): 거의 남색이고, 아래로 갈수록 아주 살짝 보랏빛 노을 기운
const DAWN: [number, string][] = [
  [0, "#232c5e"],
  [0.6, "#262a5d"],
  [1, "#3f2c60"],
];

function dawnAt(v: number): string {
  for (let k = 1; k < DAWN.length; k++) {
    const [p1, c1] = DAWN[k - 1];
    const [p2, c2] = DAWN[k];
    if (v <= p2) return mix(c1, c2, (v - p1) / (p2 - p1));
  }
  return DAWN[DAWN.length - 1][1];
}

// 마스터 색 고르기: rainbow(무지개) 또는 dawn(새벽하늘). 둘 다 남겨 둬서 바로 되돌릴 수 있다.
const MASTER_STYLE = "dawn" as "rainbow" | "dawn";

// 마스터(무지개): 둘레 면이 빨강→주황→노랑→초록→파랑→보라로 한 바퀴 돈다 (조금 부드러운 색)
function rainbowAt(fraction: number): string {
  const h = (fraction * 360) % 360;
  const sat = 0.62;
  const light = 0.6;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sat * Math.min(light, 1 - light);
  const f = (n: number) => light - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const hex = (x: number) => Math.round(x * 255).toString(16).padStart(2, "0");
  return `#${hex(f(0))}${hex(f(8))}${hex(f(4))}`;
}

function hexToRgb(hex: string): [number, number, number] {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const c = (x: number, y: number) =>
    Math.round(x + (y - x) * t)
      .toString(16)
      .padStart(2, "0");
  return `#${c(r1, r2)}${c(g1, g2)}${c(b1, b2)}`;
}

// 빛을 받는 쪽(0)에서 반대쪽(1)으로 갈수록: 밝은 → 중간 → 진한
function shade(c: GemColors, t: number): string {
  return t < 0.5
    ? mix(c.top, c.left, t / 0.5)
    : mix(c.left, c.bottomRight, (t - 0.5) / 0.5);
}

export function ShapeGem({
  tier,
  shape,
  size = 48,
}: {
  tier: TitleTier;
  shape: GemShape;
  size?: number;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className="shrink-0"
      aria-hidden
    >
      <ShapeGemBody tier={tier} shape={shape} />
    </svg>
  );
}

// 보석 그림 (svg 안에 넣는다, 64×64 기준)
export function ShapeGemBody({
  tier,
  shape,
}: {
  tier: TitleTier;
  shape: GemShape;
}) {
  const c = GEM[tier];
  const rainbowMaster = tier === "special" && MASTER_STYLE === "rainbow";
  const { n, start, sx, inner } = SHAPE[shape];
  const R = 27;
  const point = (i: number, r: number): [number, number] => {
    const a = ((start + (i * 360) / n) * Math.PI) / 180;
    return [
      +(32 + r * Math.cos(a) * sx).toFixed(2),
      +(32 + r * Math.sin(a)).toFixed(2),
    ];
  };
  const outer = Array.from({ length: n }, (_, i) => point(i, R));
  const table = Array.from({ length: n }, (_, i) => point(i, R * inner));
  const path = (ps: [number, number][]) =>
    `M${ps.map((p) => p.join(" ")).join(" L")} Z`;

  const facets = outer.map((p, i) => {
    const j = (i + 1) % n;
    // 빛은 왼쪽 위에서 온다: 면이 왼쪽 위를 볼수록 밝고, 오른쪽 아래를 볼수록 진하다
    const midAngle =
      ((start + ((i + 0.5) * 360) / n + 90 + 45) * Math.PI) / 180;
    const t = (1 - Math.cos(midAngle)) / 2;
    // 마스터는 높이에 따라 새벽하늘 색 (위 남색, 아래 노을)에 빛 방향 명암을 살짝 섞는다
    const vertical = (1 - Math.cos(midAngle - Math.PI / 4)) / 2;
    const fill =
      tier === "special"
        ? MASTER_STYLE === "rainbow"
          ? mix(rainbowAt((i + 0.5) / n), "#0a0a14", t * 0.45)
          : mix(mix(dawnAt(vertical), "#050507", t * 0.25), "#aebde4", Math.max(0, 0.5 - t) * 1.1)
        : shade(c, t);
    return { d: path([p, outer[j], table[j], table[i]]), fill };
  });

  return (
    <g strokeLinejoin="round">
      {facets.map((f, i) => (
        <path key={i} d={f.d} fill={f.fill} />
      ))}
      {/* 무지개 마스터는 가운데 면을 진주빛 흰색으로 */}
      <path d={path(table)} fill={rainbowMaster ? "#fbf9ff" : c.table} />
      <path
        d={path(table)}
        fill="none"
        stroke={c.tableLine ?? "#ffffff"}
        strokeOpacity={c.tableLine ? 1 : 0.35}
        strokeWidth={c.tableLine ? 1 : 0.8}
      />
      {c.tableLine && !rainbowMaster && (
        // 새벽별
        <g fill="#ffffff">
          <circle cx="28.5" cy="29" r="0.7" opacity="0.8" />
          <circle cx="35.5" cy="27.5" r="0.5" opacity="0.6" />
          <circle cx="33.5" cy="34.5" r="0.45" opacity="0.5" />
        </g>
      )}
      {c.tableLine && (
        <path
          d="M22 13 L23 15.6 L25.6 16.5 L23 17.4 L22 20 L21 17.4 L18.4 16.5 L21 15.6 Z"
          fill="#e8cf8a"
          opacity="0.85"
        />
      )}
      {tier === "diamond" && (
        <path
          d="M22 13 L23 15.6 L25.6 16.5 L23 17.4 L22 20 L21 17.4 L18.4 16.5 L21 15.6 Z"
          fill="#ffffff"
        />
      )}
      <path d={path(outer)} fill="none" stroke={c.outline} strokeWidth="3.4" />
    </g>
  );
}
