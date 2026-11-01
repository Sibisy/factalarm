import { PushPrompt } from "@/components/push-prompt";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-2xl font-bold">설정</h1>
        <p className="mt-1 text-slate-600">학교 코드와 닉네임은 곧 바꿀 수 있어요.</p>
      </section>
      <PushPrompt alwaysShow />
    </div>
  );
}
