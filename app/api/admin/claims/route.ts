import { NextResponse } from "next/server";
import { listClaims, requireAdmin } from "@/lib/admin-server";

export async function GET(request: Request) {
  const user = await requireAdmin();
  if (user instanceof NextResponse) return user;
  const search = (new URL(request.url).searchParams.get("q") ?? "").trim().slice(0, 50);
  return NextResponse.json(await listClaims(search));
}
