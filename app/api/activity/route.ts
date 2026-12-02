import { z } from "zod";
import { CLIENT_ACTIVITIES, getCurrentProfileId, logClientActivity, TitleError } from "@/lib/titles/server";
import { respondJson } from "../titles/respond";

const bodySchema = z.object({ kind: z.enum(CLIENT_ACTIVITIES), ref: z.string().max(80).default("") });

// 칭호 조건에 쓰는 활동 기록 (공유, 로고 누르기 등)
export async function POST(request: Request) {
  return respondJson(async () => {
    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw new TitleError("bad_request");
    await logClientActivity(await getCurrentProfileId(), parsed.data.kind, parsed.data.ref);
    return { ok: true };
  });
}
