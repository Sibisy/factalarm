// 화면에는 이 표현만 쓴다 (SPEC.md F5).
export const STAGE_LABELS = {
  CHECKING: { label: "🔍 확인 중", color: "bg-slate-600 text-white" },
  RELATED_ONLY: { label: "📰 관련 보도 있음 (판단 보류)", color: "bg-slate-500 text-white" },
  REFUTED_SINGLE: { label: "⚠️ 반박 보도 1곳", color: "bg-amber-400 text-amber-950" },
  REFUTED_MULTI: { label: "🔴 여러 언론이 반박", color: "bg-red-600 text-white" },
  SUPPORTED_SINGLE: { label: "🔵 사실이라는 보도 1곳", color: "bg-blue-700 text-white" },
  SUPPORTED_MULTI: { label: "🔵 여러 언론이 사실로 보도", color: "bg-blue-700 text-white" },
  MIXED: { label: "🟠 보도가 엇갈려요", color: "bg-orange-600 text-white" },
  OFFICIAL_REFUTED: { label: "✅ 공식 발표로 반박됨", color: "bg-emerald-700 text-white" },
  OFFICIAL_CONFIRMED: { label: "✅ 공식 발표로 확인됨", color: "bg-emerald-700 text-white" },
} as const;

export type Stage = keyof typeof STAGE_LABELS;

export const STAGES = Object.keys(STAGE_LABELS) as [Stage, ...Stage[]];

// 앞의 이모지를 뺀 문구. 알림과 도장 배지에 쓴다.
export function getStageText(stage: Stage): string {
  return STAGE_LABELS[stage].label.replace(/^\S+\s/, "");
}
