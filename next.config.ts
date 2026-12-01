import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 요약 카드 이미지가 서버에서 로고 파일을 직접 읽는다.
  outputFileTracingIncludes: {
    // 경로 이름에 라우트 그룹이 붙어도 빠지지 않게 모든 서버 함수에 넣는다 (아이콘 하나라 작다).
    "/**": ["./public/icons/icon-192.png"],
  },
  async headers() {
    return [
      {
        // 수정한 service worker가 폰에 바로 반영되도록 캐시하지 않는다.
        source: "/sw.js",
        headers: [{ key: "Cache-Control", value: "no-cache" }],
      },
    ];
  },
};

export default nextConfig;
