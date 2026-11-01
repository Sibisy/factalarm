import "server-only";
import { lookup } from "node:dns/promises";
import { parseArticleMeta } from "./article-meta";
import { now } from "./clock";
import type { NewsArticle } from "./news/types";
import { isPublicAddress } from "./public-address";

const MAX_BYTES = 300_000;
const TIMEOUT_MS = 8000;

async function readLimited(response: Response): Promise<Uint8Array> {
  const reader = response.body?.getReader();
  if (!reader) return new Uint8Array();

  const chunks: Uint8Array[] = [];
  let size = 0;
  while (size < MAX_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.length;
  }
  await reader.cancel();

  const merged = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }
  return merged;
}

function decodeHtml(bytes: Uint8Array, contentType: string): string {
  const charset = contentType.match(/charset=([\w-]+)/i)?.[1] ?? "utf-8";
  try {
    return new TextDecoder(charset).decode(bytes);
  } catch {
    return new TextDecoder().decode(bytes);
  }
}

// 학생이 낸 링크에서 제목과 짧은 설명만 읽는다. 읽을 수 없으면 null이다.
export async function fetchSubmittedArticle(rawUrl: string): Promise<NewsArticle | null> {
  if (!URL.canParse(rawUrl)) return null;
  const url = new URL(rawUrl);
  if (url.protocol !== "https:" || url.username || url.password || url.port) return null;

  const addresses = await lookup(url.hostname, { all: true }).catch(() => []);
  if (addresses.length === 0 || !addresses.every(({ address }) => isPublicAddress(address))) {
    return null;
  }

  // 다른 주소로 넘기는 응답은 따라가지 않는다. 내부 주소로 우회할 수 있기 때문이다.
  const response = await fetch(url, {
    redirect: "manual",
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { Accept: "text/html" },
  }).catch(() => null);
  if (!response?.ok) return null;

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("text/html")) return null;

  const meta = parseArticleMeta(decodeHtml(await readLimited(response), contentType));
  if (!meta) return null;

  const domain = url.hostname.replace(/^www\./, "");
  return {
    url: url.href,
    title: meta.title,
    description: meta.description,
    press: domain,
    domain,
    publishedAt: now().toISOString(),
  };
}
