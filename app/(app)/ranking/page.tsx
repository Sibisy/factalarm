import type { Metadata } from "next";
import { RankingView } from "@/components/titles/ranking-view";

export const metadata: Metadata = { title: "랭킹 · 팩트알림" };

export default function RankingPage() {
  return <RankingView />;
}
