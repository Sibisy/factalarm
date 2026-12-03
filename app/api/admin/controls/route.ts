import { NextResponse } from "next/server";
import { controlsUpdateSchema, getControls, listBlocked, setControls } from "@/lib/admin-controls";
import { logAdminAction, requireAdmin, requireRole } from "@/lib/admin-server";

// 통제 화면: 긴급 스위치·하루 제한·시연 패널 설정과 차단한 사용자 목록. 보기는 관리자 누구나.
export async function GET() {
  const user = await requireAdmin();
  if (user instanceof NextResponse) return user;
  const [controls, blocked] = await Promise.all([getControls(), listBlocked()]);
  return NextResponse.json({ controls, blocked });
}

// 설정 바꾸기는 최고 관리자만 (권한 표: docs/TITLES.md)
export async function POST(request: Request) {
  const user = await requireRole("super");
  if (user instanceof NextResponse) return user;
  const parsed = controlsUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  const controls = await setControls(parsed.data);
  await logAdminAction(user, "controls_change", null, parsed.data);
  return NextResponse.json({ controls });
}
