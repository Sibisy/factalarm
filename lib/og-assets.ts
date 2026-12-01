import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

// 공유 카드 이미지(next/og)에 쓰는 글꼴과 로고. 한 번 불러오면 기억해 둔다.
const FONT_BASE = "https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/public/static";

let fonts: Promise<{ name: string; data: ArrayBuffer; weight: 500 | 700 }[]> | null = null;

export function loadFonts() {
  fonts ??= Promise.all(
    [
      { file: "Pretendard-Medium.otf", weight: 500 as const },
      { file: "Pretendard-Bold.otf", weight: 700 as const },
    ].map(async ({ file, weight }) => {
      const response = await fetch(`${FONT_BASE}/${file}`);
      if (!response.ok) throw new Error(`글꼴 불러오기 실패: ${response.status}`);
      return { name: "Pretendard", data: await response.arrayBuffer(), weight };
    }),
  ).catch((error) => {
    fonts = null;
    throw error;
  });
  return fonts;
}

let logo: Promise<string> | null = null;

// 로고는 파일에서 읽어 이미지 안에 바로 넣는다 (자기 주소로 다시 요청하지 않게).
export function loadLogo() {
  logo ??= readFile(join(process.cwd(), "public/icons/icon-192.png")).then(
    (data) => `data:image/png;base64,${data.toString("base64")}`,
  );
  return logo;
}
