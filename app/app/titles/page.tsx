import type { Metadata } from "next";
import { TitleCodex } from "@/components/titles/title-codex";

export const metadata: Metadata = { title: "칭호 도감 · 팩트알림" };

export default function TitlesPage() {
  return <TitleCodex />;
}
