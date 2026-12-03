import type { Metadata } from "next";
import { TruthGame } from "@/components/game/truth-game";
import { GAME_CARDS, toPublicCard } from "@/lib/game/cards";

export const metadata: Metadata = { title: "진실 혹은 거짓 · 팩트알림" };

// 정답은 서버에만 두고, 화면에는 게시물 문장만 보낸다.
export default async function GamePage({ searchParams }: { searchParams: Promise<{ first?: string }> }) {
  const { first } = await searchParams;
  return <TruthGame cards={GAME_CARDS.map(toPublicCard)} first={typeof first === "string" ? first : undefined} />;
}
