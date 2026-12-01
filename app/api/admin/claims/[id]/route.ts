import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin, setClaimHidden } from "@/lib/admin-server";

const bodySchema = z.object({ hidden: z.boolean() });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!z.string().uuid().safeParse(id).success || !parsed.success) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }
  await setClaimHidden(id, parsed.data.hidden);
  return NextResponse.json({ ok: true });
}
