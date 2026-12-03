import { z } from "zod";
import { clueIndexes, GAME_CARD_BY_ID, trapIndexes } from "@/lib/game/cards";
import { proximity } from "@/lib/game/score";
import { VERDICTS, type Reveal } from "@/lib/game/types";
import { getCurrentProfileId, logServerActivity, TitleError } from "@/lib/titles/server";
import { respondJson } from "../../titles/respond";

const bodySchema = z.object({
  cardId: z.string().max(40),
  verdict: z.enum(VERDICTS),
  tapped: z.number().int().min(0).max(50).nullable(),
});

// 진실 혹은 거짓: 답을 받아 서버에서 채점하고 정답을 돌려준다. 칭호용 기록도 남긴다.
export async function POST(request: Request) {
  return respondJson(async (): Promise<Reveal> => {
    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw new TitleError("bad_request");
    const card = GAME_CARD_BY_ID.get(parsed.data.cardId);
    if (!card) throw new TitleError("bad_request");

    const { verdict, tapped } = parsed.data;
    const level = proximity(card, verdict, tapped);

    const profileId = await getCurrentProfileId();
    await logServerActivity([profileId], "game_play", card.id);
    if (level === 2) await logServerActivity([profileId], "game_reach", card.id);

    return {
      truth: card.truth,
      clues: clueIndexes(card),
      traps: trapIndexes(card),
      explanation: card.explanation,
      source: card.source,
      signals: card.signals,
      level,
    };
  });
}
