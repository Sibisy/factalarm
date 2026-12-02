import type { TitleTier } from "@/lib/titles/tiers";
import { TitleEmblem } from "./title-emblem";

export { TitleEmblem };

export type TitleView = { id: string; name: string; tier: TitleTier; condition?: string };

// 등급 강조색 (알림 글씨, 가장자리 빛)
export const TIER_ACCENT: Record<TitleTier, string> = {
  bronze: "#a5602e",
  silver: "#6b7684",
  gold: "#c98a00",
  platinum: "#2f9fb0",
  diamond: "#8b5cf6",
  special: "#f5c542",
  admin: "#1b2a4a",
};

// 이름이 들어간 작은 칩. hidden이면 이름 대신 ???
export function TitleBadge({
  title,
  size = "sm",
  hidden = false,
}: {
  title: Pick<TitleView, "name" | "tier">;
  size?: "sm" | "md";
  hidden?: boolean;
}) {
  const sm = size === "sm";
  return (
    <span
      className={`tier-chip tier-chip-${title.tier} inline-flex max-w-full items-center gap-1 rounded-md font-bold whitespace-nowrap ${
        sm ? "py-px pr-1.5 pl-0.5 text-[11px] leading-4" : "py-0.5 pr-2 pl-1 text-[12.5px] leading-5"
      }`}
    >
      <TitleEmblem tier={title.tier} size={sm ? 15 : 18} />
      <span className="tier-chip-name truncate">{hidden ? "???" : title.name}</span>
    </span>
  );
}

// 칭호 여러 개(관리자는 2개). compact면 첫 번째만 보이고 나머지는 +N
export function TitleBadges({ titles, compact = false }: { titles: TitleView[]; compact?: boolean }) {
  if (titles.length === 0) return null;
  const shown = compact ? titles.slice(0, 1) : titles;
  const rest = titles.length - shown.length;
  return (
    <span className="inline-flex min-w-0 items-center gap-1">
      {shown.map((t) => (
        <span key={t.id} className="min-w-0">
          <TitleBadge title={t} />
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
