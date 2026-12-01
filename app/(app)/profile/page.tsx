import type { Metadata } from "next";
import { ProfileView } from "@/components/profile-view";

export const metadata: Metadata = { title: "프로필 · 팩트알림" };

export default function ProfilePage() {
  return <ProfileView />;
}
