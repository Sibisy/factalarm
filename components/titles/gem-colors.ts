import type { TitleTier } from "@/lib/titles/tiers";

// 등급별 보석 색 (메달은 shape-gem.tsx가 그린다)
type Tier = Exclude<TitleTier, "admin">;

export type GemColors = {
  top: string;
  table: string;
  left: string;
  right: string;
  bottomLeft: string;
  bottomRight: string;
  outline: string;
  // 가운데 면을 두르는 가는 선 (마스터: 금선)
  tableLine?: string;
};

// 보석 색: 진하고 선명하게, 밝은 면과 어두운 면 차이를 크게
export const GEM: Record<Tier | "admin", GemColors> = {
  bronze: {
    top: "#ffd7b0",
    table: "#e99a5c",
    left: "#c9733a",
    right: "#8e4a1f",
    bottomLeft: "#a65a28",
    bottomRight: "#6b3414",
    outline: "#4a220c",
  },
  silver: {
    top: "#ffffff",
    table: "#dce3ea",
    left: "#b7c2ce",
    right: "#7d8a99",
    bottomLeft: "#96a2b0",
    bottomRight: "#5e6a78",
    outline: "#3f4955",
  },
  gold: {
    top: "#fff1b8",
    table: "#ffcf40",
    left: "#f0a91a",
    right: "#b97800",
    bottomLeft: "#d48f00",
    bottomRight: "#8a5500",
    outline: "#5e3a00",
  },
  platinum: {
    top: "#d9fff6",
    table: "#4fe0c3",
    left: "#1fb89c",
    right: "#0a7a69",
    bottomLeft: "#12957f",
    bottomRight: "#055448",
    outline: "#033a32",
  },
  diamond: {
    top: "#f1e8ff",
    table: "#b794ff",
    left: "#8b5cf6",
    right: "#5b21b6",
    bottomLeft: "#6d28d9",
    bottomRight: "#3b0f8a",
    outline: "#26085c",
  },
  special: {
    top: "#2a3466",
    table: "#151a3a",
    left: "#262b5e",
    right: "#1b2350",
    bottomLeft: "#33295f",
    bottomRight: "#3f2c60",
    outline: "#b8923a",
    tableLine: "#7d6530",
  },
  admin: {
    top: "#cfe0ff",
    table: "#4c7dff",
    left: "#2f5fe0",
    right: "#173c9e",
    bottomLeft: "#224cbe",
    bottomRight: "#0e276b",
    outline: "#f2c14e",
  },
};
