// 화면에는 이 표현만 쓴다 (SPEC.md F5). 색은 파스텔 톤 (연한 바탕 + 진한 글자, docs/DESIGN.md).
// tint·stroke: 목록 아이콘 타일. 바탕은 연하게, 선은 채도 높게 해서 잘 보이게.
// darkStroke: 어두운 바탕 위에서 쓰는 선 색 (타일 바탕은 반투명 흰색).
export const STAGE_LABELS = {
  CHECKING: { label: "🔍 확인 중", color: "bg-slate-100 text-slate-600", tint: "bg-slate-100", stroke: "text-slate-600", darkStroke: "text-slate-300" },
  RELATED_ONLY: { label: "📰 관련 보도 있음 (판단 보류)", color: "bg-slate-200 text-slate-700", tint: "bg-slate-200", stroke: "text-slate-700", darkStroke: "text-slate-200" },
  REFUTED_SINGLE: { label: "⚠️ 반박 보도 1곳", color: "bg-amber-100 text-amber-800", tint: "bg-amber-100", stroke: "text-amber-600", darkStroke: "text-amber-300" },
  REFUTED_MULTI: { label: "🔴 여러 언론이 반박", color: "bg-rose-100 text-rose-700", tint: "bg-rose-100", stroke: "text-rose-600", darkStroke: "text-rose-400" },
  SUPPORTED_SINGLE: { label: "🔵 사실이라는 보도 1곳", color: "bg-sky-100 text-sky-700", tint: "bg-sky-100", stroke: "text-sky-600", darkStroke: "text-sky-400" },
  SUPPORTED_MULTI: { label: "🔵 여러 언론이 사실로 보도", color: "bg-sky-100 text-sky-700", tint: "bg-sky-100", stroke: "text-sky-600", darkStroke: "text-sky-400" },
  MIXED: { label: "🟠 보도가 엇갈려요", color: "bg-orange-100 text-orange-700", tint: "bg-orange-100", stroke: "text-orange-600", darkStroke: "text-orange-400" },
  OFFICIAL_REFUTED: { label: "✅ 공식 발표로 반박됨", color: "bg-emerald-100 text-emerald-700", tint: "bg-emerald-100", stroke: "text-emerald-600", darkStroke: "text-emerald-400" },
  OFFICIAL_CONFIRMED: { label: "✅ 공식 발표로 확인됨", color: "bg-emerald-100 text-emerald-700", tint: "bg-emerald-100", stroke: "text-emerald-600", darkStroke: "text-emerald-400" },
} as const;

export type Stage = keyof typeof STAGE_LABELS;

export const STAGES = Object.keys(STAGE_LABELS) as [Stage, ...Stage[]];

// 앞의 이모지를 뺀 문구. 알림과 도장 배지에 쓴다.
export function getStageText(stage: Stage): string {
  return STAGE_LABELS[stage].label.replace(/^\S+\s/, "");
}
