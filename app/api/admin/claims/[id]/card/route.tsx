import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-server";
import { loadCardData } from "@/lib/share-card-data";
import { renderCardImage } from "@/lib/share-card-image";

// 관리자 화면용 요약 카드. 숨긴 소문도 만들고, 캐시에 남기지 않는다.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireAdmin();
  if (user instanceof NextResponse) return user;
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) return new Response("Bad request", { status: 400 });
  const card = await loadCardData(id, { includeHidden: true });
  if (!card) return new Response("Not found", { status: 404 });
  return renderCardImage(card, "private, no-store");
}
