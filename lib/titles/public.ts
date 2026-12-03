import type { TitleDef } from "./catalog";
import type { TitleTier } from "./tiers";

// 화면에 보내는 칭호 정보
// hidden은 숨은 칭호일 때만 true로 붙는다 (알림에서 "숨겨진 칭호 해방"을 먼저 보여줌)
export type PublicTitle = { id: string; name: string; tier: TitleTier; condition: string; hidden?: true };

export function toPublic(title: TitleDef): PublicTitle {
  return {
    id: title.id,
    name: title.name,
    tier: title.tier,
    condition: title.condition,
    ...(title.hidden ? { hidden: true as const } : {}),
  };
}
