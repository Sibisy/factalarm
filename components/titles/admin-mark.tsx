// 관리자 칭호 보석 위 표시 하나로 단계를 나눈다 (docs/TITLES.md "관리자 칭호").
// 서브: 금 점 · 일반: 금 가로 작대기 · 최고: 사파이어 입체 별 (금 테두리).

// 관리자 보석 위치·크기. 위 표시와 띄우려고 보석을 조금 작게, 아래로 둔다.
export const ADMIN_GEM_TRANSFORM = "translate(32 39) scale(0.76) translate(-32 -32)";

// 별 가운데와 크기 (보석 위쪽 끝은 약 y=18.5)
const STAR = { cx: 32, cy: 8.8, outer: 8.6, inner: 3.6 };

function starPoint(i: number, r: number): [number, number] {
  const a = -Math.PI / 2 + (i * Math.PI) / 5;
  return [+(STAR.cx + r * Math.cos(a)).toFixed(2), +(STAR.cy + r * Math.sin(a)).toFixed(2)];
}

// 사파이어 별: 팔마다 반쪽은 밝게, 반쪽은 진하게 칠해 입체감을 낸다 (빛은 왼쪽 위)
function SapphireStar({ stroke, strokeWidth }: { stroke: string; strokeWidth: number }) {
  const tips = Array.from({ length: 5 }, (_, i) => starPoint(i * 2, STAR.outer));
  const dents = Array.from({ length: 5 }, (_, i) => starPoint(i * 2 + 1, STAR.inner));
  const c = `${STAR.cx} ${STAR.cy}`;
  const halves = tips.flatMap((tip, i) => {
    const before = dents[(i + 4) % 5];
    const after = dents[i];
    return [
      { d: `M${c} L${before.join(" ")} L${tip.join(" ")} Z`, light: true },
      { d: `M${c} L${tip.join(" ")} L${after.join(" ")} Z`, light: false },
    ];
  });
  const outline = tips.flatMap((tip, i) => [tip, dents[i]]).map((p) => p.join(",")).join(" ");
  return (
    <>
      {halves.map(({ d, light }) => (
        <path key={d} d={d} fill={light ? "#a9c1ff" : "#2c4cb3"} />
      ))}
      <polygon points={outline} fill="none" stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
    </>
  );
}

export function AdminMark({
  rank,
  fill = "#f5c542",
  stroke = "#8a6410",
  strokeWidth = 1,
}: {
  rank: 1 | 2 | 3;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
}) {
  const paint = { fill, stroke, strokeWidth, strokeLinejoin: "round" as const };
  if (rank === 1) return <circle cx="32" cy="7" r="3.2" {...paint} />;
  if (rank === 2) return <rect x="21" y="5" width="22" height="4.2" rx="1.6" {...paint} />;
  return <SapphireStar stroke="#e2b23a" strokeWidth={1.2} />;
}
