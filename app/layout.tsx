import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { BottomNav } from "@/components/bottom-nav";
import { ServiceWorkerRegister } from "@/components/service-worker-register";
import "./globals.css";

export const metadata: Metadata = {
  title: "팩트알림",
  description: "의심 가는 게시물을 등록하면 정정·반박 보도가 나올 때 알려주는 앱",
  manifest: "/manifest.json",
  icons: { icon: "/icons/icon-192.png" },
};

export const viewport: Viewport = {
  themeColor: "#2563eb",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-white">
          <header className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <p className="text-lg font-bold text-blue-600">팩트알림</p>
            {process.env.DEMO_MODE === "true" && (
              <span className="rounded-full bg-purple-100 px-3 py-1 text-sm font-semibold text-purple-800">
                시연 모드
              </span>
            )}
          </header>
          <main className="flex-1 px-4 py-6">{children}</main>
          <BottomNav />
        </div>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
