import { NextResponse } from "next/server";
import { z } from "zod";
import { blockTargetSchema, isAdminProfile, resolveProfileId, setBlocked } from "@/lib/admin-controls";
import { logAdminAction, requireRole } from "@/lib/admin-server";

const bodySchema = z.object({
  target: blockTargetSchema,
  blocked: z.boolean(),
  reason: z.string().trim().max(100).optional(),
});

// 사용자 차단·해제: 일반 관리자 이상. 소문·이의 제기·프로필 ID로 사람을 찾는다.
export async function POST(request: Request) {
  const user = await requireRole("general");
  if (user instanceof NextResponse) return user;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_input" }, { status: 400 });

  const profileId = await resolveProfileId(parsed.data.target);
  if (!profileId) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (parsed.data.blocked && (await isAdminProfile(profileId))) {
    return NextResponse.json({ error: "is_admin" }, { status: 400 });
  }
  const done = await setBlocked(profileId, parsed.data.blocked, parsed.data.reason || null);
  if (!done) return NextResponse.json({ error: "not_found" }, { status: 404 });
  await logAdminAction(user, parsed.data.blocked ? "user_block" : "user_unblock", profileId, {
    reason: parsed.data.reason || null,
  });
  return NextResponse.json({ ok: true });
}
