import { loadCardData } from "@/lib/share-card-data";
import { renderCardImage } from "@/lib/share-card-image";

// 공유용 요약 카드 (1080 × 1080). 카톡 링크 미리보기와 "카드 저장"에 쓴다. 그림은 lib/share-card-image.tsx
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const card = await loadCardData(id);
  if (!card) return new Response("Not found", { status: 404 });
  return renderCardImage(card, "public, max-age=300, s-maxage=300");
}
