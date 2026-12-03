import { NextResponse } from "next/server";
import { z } from "zod";
import { canUseDemoPanel } from "@/lib/admin-controls";
import { getAdminUser } from "@/lib/admin-server";
import { checkClaimAccess } from "@/lib/claim-access";
import { advanceDemoClaim } from "@/lib/pipeline";

const bodySchema = z.object({ hours: z.union([z.literal(0), z.literal(24), z.literal(168)]) });

// 시연 패널을 쓸 수 있는지: 시연 모드이고, 관리자이거나 (설정이 "모두"이고 이 소문을 따라가는 사람)
async function demoDenied(id: string): Promise<NextResponse | null> {
  if (process.env.DEMO_MODE !== "true") return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  if (await getAdminUser().catch(() => null)) return null;
  if (!(await canUseDemoPanel())) return NextResponse.json({ error: "admins_only" }, { status: 403 });
  return checkClaimAccess(id);
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return NextResponse.json({ allowed: (await demoDenied(id)) === null });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const denied = await demoDenied(id);
  if (denied) return denied;

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "invalid_body" }, { status: 400 });

  try {
    await advanceDemoClaim(id, body.data.hours);
    return NextResponse.json({ status: "checked" });
  } catch (error) {
    console.error("시연 실행 실패", error);
    return NextResponse.json({ error: "demo_failed" }, { status: 500 });
  }
}
