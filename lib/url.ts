const URL_PATTERN = /(?:https?:\/\/|(?:www\.|m\.)?instagram\.com\/)[^\s<>"']+/i;
const INSTAGRAM_HOST = /^(?:www\.|m\.)?instagram\.com$/i;
const INSTAGRAM_POST_PATH = /^\/(p|reel|tv)\/([\w-]+)\/?$/;

// 글 속에서 첫 번째 링크를 찾는다. 인스타는 링크 앞뒤에 다른 글자를 붙이기도 한다.
export function findUrl(text: string): string | null {
  const match = text.match(URL_PATTERN);
  if (!match) return null;

  const url = match[0].replace(/[.,!?)\]]+$/, "");
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

export function isInstagramUrl(url: string): boolean {
  return URL.canParse(url) && INSTAGRAM_HOST.test(new URL(url).hostname);
}

// 같은 게시물이면 같은 주소가 되도록 정리한다. 알 수 없는 형식은 원본 그대로 둔다.
export function normalizeUrl(url: string): string {
  if (!isInstagramUrl(url)) return url;

  const match = new URL(url).pathname.match(INSTAGRAM_POST_PATH);
  if (!match) return url;

  const [, kind, code] = match;
  return `https://www.instagram.com/${kind}/${code}/`;
}
