// 관리자 칭호 보석 위 금색 표시 하나로 단계를 나눈다 (docs/TITLES.md "관리자 칭호").
// 서브: 점 · 일반: 가로 작대기 · 최고: 별. 색과 테두리는 셋 다 같다.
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
  if (rank === 1) return <circle cx="32" cy="4.5" r="3" {...paint} />;
  if (rank === 2) return <rect x="21" y="2.5" width="22" height="4" rx="1.5" {...paint} />;
  // 별: 꼭짓점 5개, 가운데 (32, 8.2). 작게 볼 때도 점과 구분되게 크게, 보석 위에 살짝 얹힌다
  const points = Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 === 0 ? 8 : 3.3;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    return `${(32 + r * Math.cos(a)).toFixed(2)},${(8.2 + r * Math.sin(a)).toFixed(2)}`;
  }).join(" ");
  return <polygon points={points} {...paint} />;
}
