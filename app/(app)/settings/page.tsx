import Link from "next/link";
import { AccountSection } from "@/components/account-section";
import { ProfileForm } from "@/components/profile-form";
import { PrivacySettings } from "@/components/privacy/privacy-settings";
import { PushPrompt } from "@/components/push-prompt";
import { RecoverySection } from "@/components/recovery-section";
import { SchoolSection } from "@/components/school-section";

export default function SettingsPage() {
  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">설정</h1>
      <AccountSection />
      <PushPrompt alwaysShow />
      <ProfileForm />
      <SchoolSection />
      <RecoverySection />
      <PrivacySettings />
      <Link
        href="/my-data"
        className="flex h-14 items-center justify-between rounded-2xl bg-slate-100 px-4 text-[15px] font-semibold text-slate-800 active:bg-slate-200"
      >
        <span>
          내 정보
          <span className="ml-2 text-[13px] font-normal text-slate-600">저장하는 정보 · 내려받기 · 탈퇴</span>
        </span>
        <span aria-hidden className="text-slate-500">›</span>
      </Link>
      {/* 다른 앱들처럼 맨 아래에 작게 둔다. 관리자만 들어갈 수 있다. */}
      <div className="border-t border-slate-100 pt-6 text-center">
        <Link href="/admin" className="text-[13px] font-medium text-slate-500 underline-offset-2 hover:underline">
          관리자 로그인
        </Link>
      </div>
    </div>
  );
}
