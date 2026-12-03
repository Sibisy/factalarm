import type { Metadata } from "next";
import { MyDataView } from "@/components/my-data-view";
import { SettingsFrame } from "@/components/settings/settings-menu";

export const metadata: Metadata = { title: "내 정보 · 팩트알림" };

export default function MyDataPage() {
  // 설정 메뉴의 "내 정보"라서 넓은 화면에서는 설정 메뉴 옆에 보인다
  return (
    <SettingsFrame>
      <MyDataView />
    </SettingsFrame>
  );
}
