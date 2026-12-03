// 관리자 단계 (순수 데이터). 화면과 서버가 함께 쓴다. 권한 표는 docs/TITLES.md

export const ADMIN_ROLES = ["super", "general", "sub"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export const ROLE_LABEL: Record<AdminRole, string> = {
  super: "최고 관리자",
  general: "일반 관리자",
  sub: "서브 관리자",
};

const ROLE_RANK: Record<AdminRole, number> = { sub: 1, general: 2, super: 3 };

// role이 min 단계 이상인지
export function hasRole(role: AdminRole | null | undefined, min: AdminRole): boolean {
  return !!role && ROLE_RANK[role] >= ROLE_RANK[min];
}

// 잠긴 기능에 보여줄 문장
export function lockMessage(min: AdminRole): string {
  return min === "super" ? "최고 관리자만 할 수 있어요" : `${ROLE_LABEL[min]} 이상만 할 수 있어요`;
}

// 단계마다 자동으로 붙는 관리자 칭호
export const ADMIN_TITLE_ID: Record<AdminRole, string> = {
  super: "super-admin",
  general: "general-admin",
  sub: "sub-admin",
};
export const ADMIN_TITLE_IDS: string[] = ADMIN_ROLES.map((role) => ADMIN_TITLE_ID[role]);
