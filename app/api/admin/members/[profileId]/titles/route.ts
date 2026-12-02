import { NextResponse } from "next/server";
import { z } from "zod";
import { logAdminAction, requireSuperAdmin } from "@/lib/admin-server";
import { grantTitle, listMemberTitles, revokeTitle, type GrantResult } from "@/lib/titles/admin";
import { TITLE_BY_ID } from "@/lib/titles/catalog";

type Props = { params: Promise<{ profileId: string }> };

// 사람 한 명의 칭호 (모든 칭호 + 가졌는지)
export async function GET(_: Request, { params }: Props) {
  const user = await requireSuperAdmin();
  if (user instanceof NextResponse) return user;
  const { profileId } = await params;
  if (!z.string().uuid().safeParse(profileId).success) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  return NextResponse.json(await listMemberTitles(profileId));
}

const bodySchema = z.object({
  action: z.enum(["grant", "revoke", "reset"]),
  titleIds: z.array(z.string().max(40)).min(1).max(100),
});

// 이 사람에게 선택한 칭호들 주기 / 빼앗기 / 초기화
export async function POST(request: Request, { params }: Props) {
  const user = await requireSuperAdmin();
  if (user instanceof NextResponse) return user;
  const { profileId } = await params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!z.string().uuid().safeParse(profileId).success || !parsed.success) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const { action, titleIds } = parsed.data;
  const total: GrantResult = { done: 0, skipped: [] };
  for (const titleId of titleIds) {
    const title = TITLE_BY_ID.get(titleId);
    if (!title || title.tier === "admin") continue;
    const result = action === "grant" ? await grantTitle(user, titleId, [profileId]) : await revokeTitle(user, titleId, [profileId], action);
    total.done += result.done;
    total.skipped.push(...result.skipped.map((s) => ({ ...s, reason: `${title.name}: ${s.reason}` })));
  }
  await logAdminAction(user, action === "grant" ? "title_grant" : action === "reset" ? "title_reset" : "title_revoke", profileId, { titleIds, count: total.done });
  return NextResponse.json(total);
}
