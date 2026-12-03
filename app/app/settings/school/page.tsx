import { SchoolSection } from "@/components/school-section";
import { SettingsSubpage } from "@/components/settings/settings-page";

export default function SchoolSettingsPage() {
  return (
    <SettingsSubpage title="우리 학교" description="학교 코드로 친구들과 모여서 학교 대항전에 나가요.">
      <SchoolSection />
    </SettingsSubpage>
  );
}
