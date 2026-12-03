import type { ReactNode } from "react";
import { getStageText, STAGE_LABELS, type Stage } from "@/lib/stage-labels";

// 목록에서 단계를 글자 대신 색 아이콘으로 보여준다 (스팀 평가 아이콘처럼).
// 색은 STAGE_LABELS와 같고, 단계 문구는 aria-label·title로 남긴다. 모두 SVG 선 그림.
const PATHS: Record<Stage, ReactNode> = {
  // 확인 중: 돋보기
  CHECKING: (
    <>
      <circle cx="11" cy="11" r="6" />
      <path d="M20 20l-4.5-4.5" />
    </>
  ),
  // 관련 보도 있음 (판단 보류): 신문
  RELATED_ONLY: (
    <>
      <path d="M5 5h11v14H7a2 2 0 0 1-2-2V5z" />
      <path d="M16 9h3v8a2 2 0 0 1-2 2" />
      <path d="M8 9h5M8 12.5h5M8 16h3" />
    </>
  ),
  // 반박 보도 1곳: X 하나
  REFUTED_SINGLE: <path d="M7 7l10 10M17 7L7 17" />,
  // 여러 언론이 반박: 겹친 X
  REFUTED_MULTI: (
    <>
      <path d="M4 7l8 8M12 7l-8 8" />
      <path d="M12 9l8 8M20 9l-8 8" />
    </>
  ),
  // 사실이라는 보도 1곳: 체크 하나
  SUPPORTED_SINGLE: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  // 여러 언론이 사실로 보도: 겹친 체크
  SUPPORTED_MULTI: (
    <>
      <path d="M2.5 12.5l4 4L15 8" />
      <path d="M10 16.5l.5.5L21 8" />
    </>
  ),
  // 보도가 엇갈려요: 서로 다른 방향 화살표
  MIXED: (
    <>
      <path d="M7 4v16M4 7l3-3 3 3" />
      <path d="M17 20V4M14 17l3 3 3-3" />
    </>
  ),
  // 공식 발표로 반박됨: 방패 안 X
  OFFICIAL_REFUTED: (
    <>
      <path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3z" />
      <path d="M9.5 9.5l5 5M14.5 9.5l-5 5" />
    </>
  ),
  // 공식 발표로 확인됨: 방패 안 체크
  OFFICIAL_CONFIRMED: (
    <>
      <path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3z" />
      <path d="M8.5 12l2.5 2.5 4.5-5" />
    </>
  ),
};

// tone="dark": 어두운 바탕 위. 같은 단계라도 바탕에 맞춰 색을 바꾼다.
export function StageIcon({
  stage,
  size = "md",
  tone = "light",
}: {
  stage: Stage;
  size?: "sm" | "md";
  tone?: "light" | "dark";
}) {
  const view = STAGE_LABELS[stage];
  const colors = tone === "dark" ? `bg-white/10 ${view.darkStroke}` : `${view.tint} ${view.stroke}`;
  const label = getStageText(stage);
  const box = size === "sm" ? "h-6 w-6 rounded-md" : "h-10 w-10 rounded-xl";
  const icon = size === "sm" ? "h-4 w-4" : "h-6 w-6";
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={`flex shrink-0 items-center justify-center ${box} ${colors}`}
    >
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        className={icon}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {PATHS[stage]}
      </svg>
    </span>
  );
}
