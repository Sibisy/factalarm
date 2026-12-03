import type { ReactNode } from "react";
import { BottomNav } from "@/components/bottom-nav";
import { HeaderAccount } from "@/components/header-account";
import { PrivacyShield } from "@/components/privacy/privacy-shield";
import { LogoLink } from "@/components/titles/logo-link";
import { TitleWatcher } from "@/components/titles/title-watcher";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="fa-app mx-auto flex min-h-dvh max-w-md flex-col bg-white">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 bg-white/95 px-5 backdrop-blur">
          <LogoLink />
          <div className="flex min-w-0 items-center justify-end gap-1.5">
            {process.env.DEMO_MODE === "true" && (
              <span className="shrink-0 rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold whitespace-nowrap text-slate-600">
                시연 모드
              </span>
            )}
            <HeaderAccount />
          </div>
        </header>
        <main className="flex-1 px-5 pt-2 pb-8">{children}</main>
        <BottomNav />
        <TitleWatcher />
      </div>
      <PrivacyShield />
    </>
  );
}
