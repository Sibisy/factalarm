import { NextResponse } from "next/server";
import { listSchools } from "@/lib/admin-schools";
import { requireAdmin } from "@/lib/admin-server";

// 학교 목록: 관리자 누구나 볼 수 있다
export async function GET() {
  const user = await requireAdmin();
  if (user instanceof NextResponse) return user;
  return NextResponse.json(await listSchools());
}
