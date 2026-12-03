import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { ServiceWorkerRegister } from "@/components/service-worker-register";
import "./globals.css";

export const metadata: Metadata = {
  title: "팩트알림",
  description: "의심 가는 게시물을 등록하면 정정·반박 보도가 나올 때 알려주는 앱",
  manifest: "/manifest.json",
  icons: { icon: "/icons/icon-192.png" },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

// 소개 페이지는 app/page.tsx(/), 학생 앱은 app/app/layout.tsx(/app), 관리자는 app/admin/layout.tsx가 틀을 만든다.
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // 앱 잠금 스크립트가 그리기 전에 html에 class를 붙여서 서버 HTML과 달라도 괜찮다고 알린다
    <html lang="ko" suppressHydrationWarning>
      <head>
        <script
          // 앱 잠금을 켰는데 이번에 아직 안 풀었으면 앱 내용을 먼저 숨긴다 (components/privacy/privacy-shield.tsx)
          dangerouslySetInnerHTML={{
            __html:
              "try{var p=JSON.parse(localStorage.getItem('factalarm:privacy')||'{}');if(p.lock&&!sessionStorage.getItem('factalarm:unlocked-at'))document.documentElement.classList.add('fa-locked')}catch(e){}",
          }}
        />
        {/* 폰트 서버에 미리 연결해서, 새 글자 묶음을 처음 받을 때 덜 기다리게 한다 */}
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body>
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
