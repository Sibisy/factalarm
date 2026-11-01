import { NextResponse } from "next/server";
import { z } from "zod";
import { checkClaimAccess } from "@/lib/claim-access";
import { advanceDemoClaim } from "@/lib/pipeline";

const bodySchema = z.object({ hours: z.union([z.literal(0), z.literal(24), z.literal(168)]) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (process.env.DEMO_MODE !== "true") {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const { id } = await params;
  const denied = await checkClaimAccess(id);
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
