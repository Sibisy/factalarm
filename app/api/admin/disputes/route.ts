import { NextResponse } from "next/server";
import { listDisputes, requireAdmin } from "@/lib/admin-server";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  return NextResponse.json(await listDisputes());
}
