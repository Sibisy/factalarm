import { NextResponse } from "next/server";
import { z } from "zod";
import { deleteSchool, updateSchool } from "@/lib/admin-schools";
import { logAdminAction, requireRole } from "@/lib/admin-server";
import { SCHOOL_CODE_PATTERN } from "@/lib/school-invite";

const bodySchema = z.union([
  z.object({ name: z.string().max(60) }),
  z.object({ isTest: z.boolean() }),
  z.object({ hidden: z.boolean() }),
  z.object({ delete: z.literal(true) }),
]);

// 학교 이름 바꾸기·테스트 표시·숨기기: 일반 관리자 이상. 지우기: 최고 관리자만 (권한 표: docs/TITLES.md)
export async function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!SCHOOL_CODE_PATTERN.test(code) || !parsed.success) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }
  const body = parsed.data;

  if ("delete" in body) {
    const user = await requireRole("super");
    if (user instanceof NextResponse) return user;
    const moved = await deleteSchool(code);
    if (moved === null) return NextResponse.json({ error: "not_found" }, { status: 404 });
    await logAdminAction(user, "school_delete", code, { moved });
    return NextResponse.json({ ok: true, moved });
  }

  const user = await requireRole("general");
  if (user instanceof NextResponse) return user;
  const result = await updateSchool(code, body);
  if (result !== "ok") {
    return NextResponse.json({ error: result }, { status: result === "not_found" ? 404 : 400 });
  }
  const action =
    "name" in body
      ? "school_rename"
      : "isTest" in body
        ? body.isTest ? "school_mark_test" : "school_unmark_test"
        : body.hidden ? "school_hide" : "school_show";
  await logAdminAction(user, action, code, "name" in body ? { value: body.name.trim() } : null);
  return NextResponse.json({ ok: true });
}
