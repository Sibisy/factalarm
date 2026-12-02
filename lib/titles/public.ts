import type { TitleDef } from "./catalog";
import type { TitleTier } from "./tiers";

// 화면에 보내는 칭호 정보
export type PublicTitle = { id: string; name: string; tier: TitleTier; condition: string };

export function toPublic(title: TitleDef): PublicTitle {
  return { id: title.id, name: title.name, tier: title.tier, condition: title.condition };
}
