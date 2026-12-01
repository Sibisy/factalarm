import { AccountSection } from "@/components/account-section";
import { ProfileForm } from "@/components/profile-form";
import { PushPrompt } from "@/components/push-prompt";
import { RecoverySection } from "@/components/recovery-section";

export default function SettingsPage() {
  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">설정</h1>
      <AccountSection />
      <PushPrompt alwaysShow />
      <ProfileForm />
      <RecoverySection />
    </div>
  );
}
