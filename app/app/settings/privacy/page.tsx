import { PrivacySettings } from "@/components/privacy/privacy-settings";
import { PushPrompt } from "@/components/push-prompt";
import { SettingsSubpage } from "@/components/settings/settings-page";

// 이 폰에서 켜고 끄는 것: 알림, 소문 가리기, 앱 잠금
export default function PrivacySettingsPage() {
  return (
    <SettingsSubpage title="알림·사생활 보호" description="이 폰에서만 바뀌는 설정이에요.">
      <section className="space-y-3">
        <h2 className="type-h2">알림</h2>
        <PushPrompt alwaysShow />
      </section>
      <section className="space-y-3 border-t border-slate-100 pt-6">
        <h2 className="type-h2">사생활 보호</h2>
        <PrivacySettings />
      </section>
    </SettingsSubpage>
  );
}
