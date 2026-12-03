import { AccountSection } from "@/components/account-section";
import { ProfileForm } from "@/components/profile-form";
import { RecoverySection } from "@/components/recovery-section";
import { SettingsSubpage } from "@/components/settings/settings-page";

// 계정에 딸린 것을 한 화면에: 로그인 상태, 닉네임, 기록 옮기기
export default function AccountSettingsPage() {
  return (
    <SettingsSubpage title="계정" description="가입하지 않아도 쓸 수 있어요. 가입하면 다른 폰에서도 기록을 볼 수 있어요.">
      <AccountSection />
      <section className="space-y-3 border-t border-slate-100 pt-6">
        <div>
          <h2 className="type-h2">닉네임</h2>
          <p className="mt-0.5 text-[13px] text-slate-600">프로필을 공개하면 랭킹에 보여요. 비워 두면 익명의 팩트러로 보여요.</p>
        </div>
        <ProfileForm />
      </section>
      <section className="border-t border-slate-100 pt-6">
        <RecoverySection />
      </section>
    </SettingsSubpage>
  );
}
