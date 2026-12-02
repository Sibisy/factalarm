import { z } from "zod";
import { equipTitle, getCurrentProfileId, getEquipped, TitleError } from "@/lib/titles/server";
import { respondJson } from "../respond";

const bodySchema = z.object({ titleId: z.string().max(40).nullable() });

// 지금 단 대표 칭호
export async function GET() {
  return respondJson(async () => ({ title: await getEquipped(await getCurrentProfileId()) }));
}

// 대표 칭호 달기 (null이면 떼기)
export async function POST(request: Request) {
  return respondJson(async () => {
    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw new TitleError("bad_request");
    const profileId = await getCurrentProfileId();
    await equipTitle(profileId, parsed.data.titleId);
    return { title: await getEquipped(profileId) };
  });
}
