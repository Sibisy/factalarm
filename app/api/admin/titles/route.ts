import { NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/admin-server";
import { listAdminTitles } from "@/lib/titles/admin";

// 모든 칭호와 가진 사람 수 (최고 관리자만)
export async function GET() {
  const user = await requireSuperAdmin();
  if (user instanceof NextResponse) return user;
  return NextResponse.json(await listAdminTitles());
}
