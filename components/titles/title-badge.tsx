import type { TitleTier } from "@/lib/titles/tiers";
import { TitleEmblem, type EmblemLook } from "./title-emblem";

export { TitleEmblem, type EmblemLook };

export type TitleView = { id: string; name: string; tier: TitleTier; condition?: string; hidden?: true };

// 등급 강조색 (알림 글씨, 가장자리 빛)
export const TIER_ACCENT: Record<TitleTier, string> = {
  bronze: "#b46a36",
  silver: "#6b7684",
  gold: "#c98a00",
  platinum: "#1f9ea5",
  diamond: "#7048e8",
  special: "#d6a21c",
  admin: "#2a4178",
};

// 골드 이상은 빛이 가끔 지나간다 (높을수록 자주)
const SHINE: Record<TitleTier, string> = {
  bronze: "",
  silver: "",
  gold: "tchip-shine tchip-shine-slow",
  platinum: "tchip-shine",
  diamond: "tchip-shine tchip-shine-fast",
  special: "tchip-shine tchip-shine-fast",
  admin: "tchip-shine tchip-shine-slow",
};

// 이름이 들어간 작은 칩. hidden이면 이름 대신 ???
export function TitleBadge({
  title,
  size = "sm",
  hidden = false,
  look = "facet",
}: {
  title: Pick<TitleView, "name" | "tier">;
  size?: "sm" | "md";
  hidden?: boolean;
  look?: EmblemLook;
}) {
  const sm = size === "sm";
  const chip = look === "sticker" ? "sticker" : "facet";
  return (
    <span
      className={`tchip-${chip} tchip-${chip}-${title.tier} ${hidden ? "" : SHINE[title.tier]} inline-flex max-w-full min-w-0 items-center gap-1 rounded-md font-bold whitespace-nowrap ${
        sm ? "py-px pr-1.5 pl-1 text-[11px] leading-4" : "py-0.5 pr-2 pl-1 text-[12.5px] leading-5"
      }`}
    >
      <TitleEmblem tier={title.tier} name={title.name} look={look} size={sm ? 15 : 18} />
      <span className="truncate">{hidden ? "???" : title.name}</span>
    </span>
  );
}

// 칭호 여러 개(관리자는 2개). compact면 첫 번째만 보이고 나머지는 +N
export function TitleBadges({
  titles,
  compact = false,
  look = "facet",
}: {
  titles: TitleView[];
  compact?: boolean;
  look?: EmblemLook;
}) {
  if (titles.length === 0) return null;
  const shown = compact ? titles.slice(0, 1) : titles;
  const rest = titles.length - shown.length;
  return (
    <span className="inline-flex min-w-0 items-center gap-1">
      {shown.map((t) => (
        <span key={t.id} className="min-w-0">
          <TitleBadge title={t} look={look} />
        </span>
      ))}
      {rest > 0 && (
        <span className="shrink-0 rounded-md bg-slate-100 px-1 text-[11px] leading-4 font-semibold text-slate-500">
          +{rest}
        </span>
      )}
    </span>
  );
}
