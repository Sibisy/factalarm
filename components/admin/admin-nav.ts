import type { Stage } from "@/lib/stage-labels";

// 대시보드나 관리자 홈에서 숫자·줄을 누르면 해당 목록으로 걸러서 보여준다.
export type ClaimFilter = {
  label: string;
  stage?: Stage;
  category?: string;
  date?: string;
  hidden?: boolean;
  sort?: "followers";
};

export type MemberFilter = {
  label: string;
  school?: string;
  push?: boolean;
};

export type NavTarget =
  | { tab: "claims"; filter?: ClaimFilter }
  | { tab: "members"; filter?: MemberFilter }
  | { tab: "disputes" }
  | { tab: "stats" }
  | { tab: "notice" }
  | { tab: "actions" };

export type Navigate = (target: NavTarget) => void;
