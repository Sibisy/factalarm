import type { TitleTier } from "@/lib/titles/tiers";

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

const ICON_COLOR: Record<TitleTier, string> = {
  bronze: "#fff7ef",
  silver: "#5b6672",
  gold: "#7a4f00",
  platinum: "#ffffff",
  diamond: "#ffffff",
  special: "#f5c542",
  admin: "#ffffff",
};

function EmblemIcon({ tier }: { tier: TitleTier }) {
  const color = ICON_COLOR[tier];
  if (tier === "admin") {
    return <path d="M12 4l6 2.2v5c0 3.9-2.6 6.9-6 8-3.4-1.1-6-4.1-6-8v-5z" fill={color} />;
  }
  if (tier === "diamond") {
    return (
      <path
        d="M8 6h8l3 4-7 9-7-9zM5 10h14M10 6l-1.5 4L12 19l3.5-9L14 6"
        fill="none"
        stroke={color}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    );
  }
  return (
    <path
      d="M12 5.2l1.9 4.1 4.5.5-3.4 3 1 4.4L12 15l-4 2.2 1-4.4-3.4-3 4.5-.5z"
      fill={color}
      stroke={tier === "special" ? "none" : "rgba(0,0,0,0.08)"}
      strokeWidth="0.6"
    />
  );
}

// 육각형 메달
export function TitleEmblem({ tier, size = 40 }: { tier: TitleTier; size?: number }) {
  return (
    <span
      className={`tier-emblem tier-emblem-${tier} inline-flex shrink-0 items-center justify-center`}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <svg viewBox="0 0 24 24" style={{ width: size * 0.6, height: size * 0.6 }}>
        <EmblemIcon tier={tier} />
      </svg>
    </span>
  );
}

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
      className={`tier-chip tier-chip-${title.tier} inline-flex max-w-full items-center gap-1 rounded-md font-semibold whitespace-nowrap ${
        sm ? "py-px pr-1.5 pl-1 text-[11px] leading-4" : "py-0.5 pr-2 pl-1 text-[12.5px] leading-5"
      }`}
    >
      <TitleEmblem tier={title.tier} size={sm ? 12 : 15} />
      <span className="truncate">{hidden ? "???" : title.name}</span>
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
