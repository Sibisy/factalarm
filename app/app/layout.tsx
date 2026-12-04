import type { ReactNode } from "react";
import { BottomNav, SideNav } from "@/components/bottom-nav";
import { HeaderAccount } from "@/components/header-account";
import { HeaderBack } from "@/components/header-back";
import { PrivacyShield } from "@/components/privacy/privacy-shield";
import { LogoLink } from "@/components/titles/logo-link";
import { TitleWatcher } from "@/components/titles/title-watcher";
import { ViewFrame } from "@/components/view-frame";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {/* 폰: 가운데 한 줄 + 아래 메뉴. 넓은 화면(lg): 왼쪽 메뉴 + 회색 바탕 위 흰 판 (docs/DESIGN.md "넓은 화면") */}
      {/* ViewFrame: 배치를 정하는 틀(@container). 컴퓨터에서 폰 비율로 바꿔 볼 수 있다 */}
      <ViewFrame>
        <div className="fa-app mx-auto flex min-h-dvh max-w-md bg-white @5xl:max-w-[1280px] @5xl:bg-slate-100">
          <SideNav logo={<LogoLink />} />
          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 bg-white/95 px-5 backdrop-blur @5xl:border-b @5xl:border-slate-200 @5xl:px-8">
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
            <main className="flex-1 px-5 pt-2 pb-8 @5xl:px-8 @5xl:pt-6">
              {/* 넓은 화면에서 화면이 스스로 판을 나누지 않으면(data-panels 없음) 흰 판 하나에 담는다 */}
              <div className="@5xl:rounded-2xl @5xl:bg-white @5xl:p-8 @5xl:has-[>[data-panels]]:bg-transparent @5xl:has-[>[data-panels]]:p-0">
                {children}
              </div>
            </main>
            <BottomNav />
          </div>
          <TitleWatcher />
        </div>
      </ViewFrame>
      <PrivacyShield />
    </>
  );
}
