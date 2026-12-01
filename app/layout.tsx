import type { Metadata, Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { BottomNav } from "@/components/bottom-nav";
import { HeaderAccount } from "@/components/header-account";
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

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body>
        <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-white">
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-white/95 px-5 backdrop-blur">
            <Link href="/" className="flex items-center gap-2 active:opacity-70">
              <Image src="/icons/icon-192.png" alt="" width={28} height={28} className="rounded-lg" priority />
              <span className="text-lg font-bold">팩트알림</span>
            </Link>
            <div className="flex items-center gap-1.5">
              {process.env.DEMO_MODE === "true" && (
                <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">
                  시연 모드
                </span>
              )}
              <HeaderAccount />
            </div>
          </header>
          <main className="flex-1 px-5 pt-2 pb-8">{children}</main>
          <BottomNav />
        </div>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
