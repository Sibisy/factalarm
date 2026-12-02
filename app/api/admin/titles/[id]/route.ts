import { NextResponse } from "next/server";
import { z } from "zod";
import { logAdminAction, requireSuperAdmin } from "@/lib/admin-server";
import { grantTitle, listTitleHolders, revokeTitle } from "@/lib/titles/admin";
import { TITLE_BY_ID } from "@/lib/titles/catalog";

type Props = { params: Promise<{ id: string }> };

// 칭호 하나: 가입한 사람 전부와 그 칭호를 가졌는지
export async function GET(_: Request, { params }: Props) {
  const user = await requireSuperAdmin();
  if (user instanceof NextResponse) return user;
  const { id } = await params;
  if (!TITLE_BY_ID.has(id)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json(await listTitleHolders(id));
}

const bodySchema = z.object({
  action: z.enum(["grant", "revoke", "reset"]),
  profileIds: z.array(z.string().uuid()).min(1).max(1000),
});

// 선택한 사람들에게 이 칭호 주기 / 빼앗기 / 초기화
export async function POST(request: Request, { params }: Props) {
  const user = await requireSuperAdmin();
  if (user instanceof NextResponse) return user;
  const { id } = await params;
  if (!TITLE_BY_ID.has(id)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  const { action, profileIds } = parsed.data;
  const result = action === "grant" ? await grantTitle(user, id, profileIds) : await revokeTitle(user, id, profileIds, action);
  await logAdminAction(user, action === "grant" ? "title_grant" : action === "reset" ? "title_reset" : "title_revoke", id, {
    count: result.done,
    profileIds: profileIds.slice(0, 50),
  });
  return NextResponse.json(result);
}
