import AccountSettingsPage from "./account/page";
import {
  AdminLoginLink,
  SettingsMenu,
} from "@/components/settings/settings-menu";

// 설정 1단계. 폰: 메뉴만 보여주고, 누르면 2단계 화면(/app/settings/...)으로 넘어간다.
// 넓은 화면(lg): 메뉴는 왼쪽(SettingsFrame)에 늘 있으니, 첫 메뉴(계정)를 바로 연다.
export default function SettingsPage() {
  return (
    <>
      <div className="space-y-7 @5xl:hidden">
        <h1 className="type-h1">설정</h1>
        <SettingsMenu />
        <AdminLoginLink />
      </div>
      <div className="hidden @5xl:block">
        <AccountSettingsPage />
      </div>
    </>
  );
}
