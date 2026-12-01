import { NextResponse } from "next/server";
import { z } from "zod";
import { logAdminAction, requireAdmin } from "@/lib/admin-server";
import { checkClaim } from "@/lib/pipeline";

// 관리자가 소문 하나를 지금 바로 다시 검색한다 (AI 비용이 드니 관리자만).
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireAdmin();
  if (user instanceof NextResponse) return user;
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }
  try {
    await checkClaim(id);
    await logAdminAction(user, "claim_recheck", id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("관리자 다시 검색 실패", error);
    return NextResponse.json({ error: "check_failed" }, { status: 500 });
  }
}
