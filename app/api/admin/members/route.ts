import { NextResponse } from "next/server";
import { listMembers, requireAdmin } from "@/lib/admin-server";

export async function GET() {
  const user = await requireAdmin();
  if (user instanceof NextResponse) return user;
  return NextResponse.json(await listMembers());
}
