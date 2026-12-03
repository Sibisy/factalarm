import type { ReactNode } from "react";
import { BottomNav, SideNav } from "@/components/bottom-nav";
import { HeaderAccount } from "@/components/header-account";
import { HeaderBack } from "@/components/header-back";
import { PrivacyShield } from "@/components/privacy/privacy-shield";
import { LogoLink } from "@/components/titles/logo-link";
import { TitleWatcher } from "@/components/titles/title-watcher";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {/* 폰: 가운데 한 줄 + 아래 메뉴. 넓은 화면(lg): 왼쪽 메뉴 + 회색 바탕 위 흰 판 (docs/DESIGN.md "넓은 화면") */}
      <div className="fa-app mx-auto flex min-h-dvh max-w-md bg-white lg:max-w-[1280px] lg:bg-slate-100">
        <SideNav logo={<LogoLink />} />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 bg-white/95 px-5 backdrop-blur lg:border-b lg:border-slate-200 lg:px-8">
            {/* 탭 첫 화면은 로고, 나머지 화면은 이전 버튼 */}
            <HeaderBack logo={<LogoLink />} />
            <div className="flex min-w-0 items-center justify-end gap-1.5">
              {process.env.DEMO_MODE === "true" && (
                <span className="shrink-0 rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold whitespace-nowrap text-slate-600">
                  시연 모드
                </span>
              )}
              <HeaderAccount />
            </div>
          </header>
          <main className="flex-1 px-5 pt-2 pb-8 lg:px-8 lg:pt-6">
            {/* 넓은 화면에서 화면이 스스로 판을 나누지 않으면(data-panels 없음) 흰 판 하나에 담는다 */}
            <div className="lg:rounded-2xl lg:bg-white lg:p-8 lg:has-[>[data-panels]]:bg-transparent lg:has-[>[data-panels]]:p-0">
              {children}
            </div>
          </main>
          <BottomNav />
        </div>
        <TitleWatcher />
      </div>
      <PrivacyShield />
    </>
  );
}
