import { z } from "zod";
import { equipTitle, getAdminTitle, getCurrentProfileId, getEquipped, TitleError } from "@/lib/titles/server";
import { respondJson } from "../respond";

const bodySchema = z.object({ titleId: z.string().max(40).nullable() });

// 지금 단 대표 칭호와 관리자 칭호 (관리자 칭호는 따로 달지 않아도 같이 보인다)
export async function GET() {
  return respondJson(async () => {
    const profileId = await getCurrentProfileId();
    const [title, adminTitle] = await Promise.all([getEquipped(profileId), getAdminTitle(profileId)]);
    return { title, adminTitle };
  });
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
