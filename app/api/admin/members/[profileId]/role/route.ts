import { NextResponse } from "next/server";
import { z } from "zod";
import { ADMIN_ROLES } from "@/lib/admin-roles";
import { logAdminAction, requireSuperAdmin, setMemberRole } from "@/lib/admin-server";

const bodySchema = z.object({ role: z.enum(ADMIN_ROLES).nullable() });

const ERRORS = {
  no_account: "회원가입한 사람만 관리자로 임명할 수 있어요.",
  last_super: "최고 관리자가 한 명도 없게 될 수는 없어요.",
} as const;

// 관리자 임명·단계 바꾸기·해제 (최고 관리자만). 관리자 칭호도 단계에 맞춰 바뀐다.
export async function POST(request: Request, { params }: { params: Promise<{ profileId: string }> }) {
  const user = await requireSuperAdmin();
  if (user instanceof NextResponse) return user;
  const { profileId } = await params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!z.string().uuid().safeParse(profileId).success || !parsed.success) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  const result = await setMemberRole(user, profileId, parsed.data.role);
  if (result !== "ok") return NextResponse.json({ error: result, message: ERRORS[result] }, { status: 409 });
  await logAdminAction(user, parsed.data.role ? "admin_role_set" : "admin_role_clear", profileId, { role: parsed.data.role });
  return NextResponse.json({ ok: true });
}
