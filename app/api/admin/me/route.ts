import { NextResponse } from "next/server";
import { getAdminUser } from "@/lib/admin-server";

export async function GET() {
  const user = await getAdminUser().catch(() => null);
  return NextResponse.json({ admin: user !== null, username: user?.username ?? null, role: user?.role ?? null });
}
