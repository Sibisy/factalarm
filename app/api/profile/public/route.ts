import { z } from "zod";
import { getCurrentProfileId, getProfilePublic, setProfilePublic, TitleError } from "@/lib/titles/server";
import { respondJson } from "../../titles/respond";

const bodySchema = z.object({ public: z.boolean() });

// 프로필 공개 여부 (기본은 숨김, 공개한 사람만 랭킹에 나온다)
export async function GET() {
  return respondJson(async () => ({ public: await getProfilePublic(await getCurrentProfileId()) }));
}

export async function POST(request: Request) {
  return respondJson(async () => {
    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw new TitleError("bad_request");
    const profileId = await getCurrentProfileId();
    await setProfilePublic(profileId, parsed.data.public);
    return { public: parsed.data.public };
  });
}
