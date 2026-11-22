import { z } from "zod";
import type { NewsArticle } from "./types";

export const naverResponseSchema = z.object({
  items: z.array(
    z.object({
      title: z.string(),
      originallink: z.string(),
      link: z.string(),
      description: z.string(),
      pubDate: z.string(),
    }),
  ),
});

type NaverItem = z.infer<typeof naverResponseSchema>["items"][number];

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
};

// 검색 결과에는 강조용 <b> 태그와 특수문자 코드가 섞여 있다.
export function cleanNaverText(text: string): string {
  return text
    .replace(/<[^>]*>/g, "")
    .replace(/&(?:amp|lt|gt|quot|#39|apos);/g, (entity) => ENTITIES[entity])
    .trim();
}

export function toNewsArticle(item: NaverItem): NewsArticle | null {
  const url = item.originallink || item.link;
  const publishedAt = new Date(item.pubDate);
  if (!URL.canParse(url) || Number.isNaN(publishedAt.getTime())) return null;

  const domain = new URL(url).hostname.replace(/^www\./, "");
  return {
    url,
    title: cleanNaverText(item.title),
    description: cleanNaverText(item.description),
    press: domain,
    domain,
    publishedAt: publishedAt.toISOString(),
  };
}
