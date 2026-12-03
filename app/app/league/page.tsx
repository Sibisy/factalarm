import type { Metadata } from "next";
import { LeagueView } from "@/components/league-view";

export const metadata: Metadata = { title: "학교 대항전 · 팩트알림" };

export default function LeaguePage() {
  return <LeagueView />;
}
