const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
};

export type ArticleMeta = { title: string; description: string };

const MAX_DESCRIPTION_LENGTH = 200;

function decodeEntities(text: string): string {
  return text.replace(/&(?:amp|lt|gt|quot|#39|apos);/g, (entity) => ENTITIES[entity]).trim();
}

function findMetaContent(html: string, name: string): string | null {
  const tags = html.match(/<meta\b[^>]*>/gi) ?? [];
  for (const tag of tags) {
    const key = tag.match(/\b(?:property|name)\s*=\s*["']([^"']+)["']/i)?.[1];
    const content = tag.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    if (key?.toLowerCase() === name && content) return content[1] ?? content[2];
  }
  return null;
}

// 기사 본문은 읽지 않고 제목과 짧은 설명만 꺼낸다.
export function parseArticleMeta(html: string): ArticleMeta | null {
  const rawTitle =
    findMetaContent(html, "og:title") ?? html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1];
  if (!rawTitle?.trim()) return null;

  const rawDescription =
    findMetaContent(html, "og:description") ?? findMetaContent(html, "description") ?? "";

  return {
    title: decodeEntities(rawTitle),
    description: decodeEntities(rawDescription).slice(0, MAX_DESCRIPTION_LENGTH),
  };
}
