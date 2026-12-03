import { NextResponse } from "next/server";
import { z } from "zod";
import { clearNickname } from "@/lib/admin-controls";
import { logAdminAction, requireRole } from "@/lib/admin-server";

const bodySchema = z.object({ profileId: z.string().uuid() });

// 부적절한 닉네임 지우기: 일반 관리자 이상
export async function POST(request: Request) {
  const user = await requireRole("general");
  if (user instanceof NextResponse) return user;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  const done = await clearNickname(parsed.data.profileId);
  if (!done) return NextResponse.json({ error: "not_found" }, { status: 404 });
  await logAdminAction(user, "nickname_clear", parsed.data.profileId);
  return NextResponse.json({ ok: true });
}
