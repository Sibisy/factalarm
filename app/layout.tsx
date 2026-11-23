import type { Metadata, Viewport } from "next";
import { Noto_Serif_KR } from "next/font/google";
import type { ReactNode } from "react";
import { BottomNav } from "@/components/bottom-nav";
import { MastheadDate } from "@/components/masthead-date";
import { ServiceWorkerRegister } from "@/components/service-worker-register";
import "./globals.css";

const serif = Noto_Serif_KR({
  weight: ["700", "900"],
  subsets: ["latin"],
  preload: false,
  variable: "--font-serif-kr",
});

export const metadata: Metadata = {
  title: "팩트알림",
  description: "의심 가는 게시물을 등록하면 정정·반박 보도가 나올 때 알려주는 앱",
  manifest: "/manifest.json",
  icons: { icon: "/icons/icon-192.png" },
};

export const viewport: Viewport = {
  themeColor: "#1c1b18",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" className={serif.variable}>
      <body>
        <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-[#faf7f0] shadow-sm">
          <header className="px-4 pt-4">
            <div className="flex items-center justify-between border-b border-slate-900 pb-1 text-xs text-slate-600">
              <MastheadDate />
              {process.env.DEMO_MODE === "true" ? (
                <span className="font-semibold text-purple-800">시연 모드</span>
              ) : (
                <span>학생 소문 추적</span>
              )}
            </div>
            <p className="py-2 text-center font-serif text-4xl font-black tracking-tight">팩트알림</p>
            <div className="border-t-4 border-double border-slate-900" />
          </header>
          <main className="flex-1 px-4 py-6">{children}</main>
          <BottomNav />
        </div>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
