import { NextResponse } from "next/server";
import { z } from "zod";
import { logAdminAction, requireRole, setClaimHidden, setClaimTest } from "@/lib/admin-server";

const bodySchema = z.union([z.object({ hidden: z.boolean() }), z.object({ isTest: z.boolean() })]);

// 소문 숨기기·테스트 표시: 일반 관리자 이상
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("general");
  if (user instanceof NextResponse) return user;
  const { id } = await params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!z.string().uuid().safeParse(id).success || !parsed.success) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }

  if ("hidden" in parsed.data) {
    await setClaimHidden(id, parsed.data.hidden);
    await logAdminAction(user, parsed.data.hidden ? "claim_hide" : "claim_show", id);
  } else {
    await setClaimTest(id, parsed.data.isTest);
    await logAdminAction(user, parsed.data.isTest ? "claim_mark_test" : "claim_unmark_test", id);
  }
  return NextResponse.json({ ok: true });
}
