import type { Metadata } from "next";
import { ClaimDetail } from "@/components/claim-detail";

type Props = { params: Promise<{ id: string }> };

// 카톡 등에 링크를 보내면 요약 카드가 미리보기로 뜬다.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const image = { url: `/app/claims/${id}/card`, width: 1080, height: 1080 };
  return {
    title: "팩트알림",
    description: "인스타에서 본 소문, 기사로는 어떻게 나왔는지 확인해요",
    openGraph: { images: [image] },
    twitter: { card: "summary_large_image", images: [image.url] },
  };
}

export default async function ClaimPage({ params }: Props) {
  const { id } = await params;
  return <ClaimDetail id={id} demoMode={process.env.DEMO_MODE === "true"} />;
}
