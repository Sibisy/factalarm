import { NextResponse } from "next/server";
import { z } from "zod";
import { getSettings, logAdminAction, noticeSchema, requireAdmin, requireRole, setSetting } from "@/lib/admin-server";

export async function GET() {
  const user = await requireAdmin();
  if (user instanceof NextResponse) return user;
  return NextResponse.json(await getSettings());
}

const bodySchema = z.union([
  z.object({ statsSince: z.string().datetime({ offset: true }) }),
  z.object({ notice: noticeSchema }),
]);

export async function POST(request: Request) {
  const user = await requireAdmin();
  if (user instanceof NextResponse) return user;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_input" }, { status: 400 });

  if ("statsSince" in parsed.data) {
    await setSetting("stats_since", new Date(parsed.data.statsSince).toISOString());
    await logAdminAction(user, "stats_since", null, { value: parsed.data.statsSince });
  } else {
    // 공지 쓰기: 일반 관리자 이상
    const allowed = await requireRole("general");
    if (allowed instanceof NextResponse) return allowed;
    await setSetting("notice", parsed.data.notice);
    await logAdminAction(user, "notice", null, { value: parsed.data.notice });
  }
  return NextResponse.json({ ok: true });
}
