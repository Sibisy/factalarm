import { NextResponse } from "next/server";
import { z } from "zod";
import { logAdminAction, requireAdmin, setDisputeStatus } from "@/lib/admin-server";

const bodySchema = z.object({ status: z.enum(["open", "reviewed", "accepted", "closed"]) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireAdmin();
  if (user instanceof NextResponse) return user;
  const { id } = await params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!z.string().uuid().safeParse(id).success || !parsed.success) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }
  await setDisputeStatus(id, parsed.data.status);
  await logAdminAction(user, "dispute_status", id, { status: parsed.data.status });
  return NextResponse.json({ ok: true });
}
