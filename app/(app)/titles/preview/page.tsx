import type { Metadata } from "next";
import { TitlePreview } from "@/components/titles/title-preview";

export const metadata: Metadata = {
  title: "칭호 디자인 미리보기 · 팩트알림",
  robots: { index: false },
};

export default function TitlePreviewPage() {
  return <TitlePreview />;
}
