// 칭호 등급 (순수 데이터). 설계는 docs/TITLES.md

export type TitleTier = "bronze" | "silver" | "gold" | "platinum" | "diamond" | "special" | "admin";

export const TIER_ORDER: TitleTier[] = ["bronze", "silver", "gold", "platinum", "diamond", "special", "admin"];

export const TIER_LABEL: Record<TitleTier, string> = {
  bronze: "브론즈",
  silver: "실버",
  gold: "골드",
  platinum: "플래티넘",
  diamond: "다이아",
  special: "마스터",
  admin: "관리자",
};

// 새 칭호 알림이 떠 있는 시간(ms). 높은 등급일수록 오래 보여준다.
export const TOAST_DURATION: Record<TitleTier, number> = {
  bronze: 3200,
  silver: 3400,
  gold: 3800,
  platinum: 4200,
  diamond: 4800,
  special: 5400,
  admin: 0,
};

// 알림 효과: 등급이 오를수록 앞 등급 효과에 하나씩 더한다.
export function toastEffects(tier: TitleTier) {
  const rank = TIER_ORDER.indexOf(tier);
  return {
    shine: rank >= 1 && tier !== "admin",
    sparkles: rank >= 2 && tier !== "admin",
    edgeGlow: rank >= 3 && tier !== "admin",
    vibrate: tier === "diamond" || tier === "special",
    dim: tier === "special",
  };
}

// 관리자 알림은 띄우지 않는다 (최고 관리자가 직접 주기 때문).
export function showsToast(tier: TitleTier): boolean {
  return tier !== "admin";
}
