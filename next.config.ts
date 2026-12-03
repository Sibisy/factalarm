import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 개발 서버(npm run dev)만 쓰는 설정. localhost가 아닌 주소(127.0.0.1, 같은 와이파이의 폰)로 열어도
  // 화면 스크립트가 막히지 않게 한다. 막히면 화면이 스켈레톤에서 멈춘다. 배포에는 영향 없음.
  allowedDevOrigins: ["127.0.0.1", "172.16.*.*", "192.168.*.*", "10.*.*.*"],
  // 요약 카드 이미지가 서버에서 로고 파일을 직접 읽는다.
  outputFileTracingIncludes: {
    // 경로 이름에 라우트 그룹이 붙어도 빠지지 않게 모든 서버 함수에 넣는다 (아이콘 하나라 작다).
    "/**": ["./public/icons/icon-192.png"],
  },
  // 앱 화면은 /app 아래로 옮겼다 (2026-12-03). 이미 퍼진 공유·초대·알림 링크는 새 주소로 넘긴다.
  async redirects() {
    const moved = ["claims", "game", "join", "league", "login", "my-data", "new", "profile", "ranking", "school", "settings", "share", "signup", "titles"];
    return moved.flatMap((name) => [
      { source: `/${name}`, destination: `/app/${name}`, permanent: true },
      { source: `/${name}/:path*`, destination: `/app/${name}/:path*`, permanent: true },
    ]);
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
