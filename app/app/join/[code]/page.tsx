import type { Metadata } from "next";
import { JoinSchool } from "@/components/join-school";
import { getSchoolByCode } from "@/lib/school-server";

type Props = { params: Promise<{ code: string }>; searchParams: Promise<{ from?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  const school = await getSchoolByCode(code).catch(() => null);
  const title = school ? `${school.name} 팩트알림에 들어오세요` : "팩트알림";
  const image = { url: `/app/join/${code}/card`, width: 1200, height: 630 };
  return {
    title,
    description: "학교 코드를 넣고 우리 학교에서 도는 소문이 진짜인지 같이 확인해요",
    openGraph: { title, images: [image] },
    twitter: { card: "summary_large_image", images: [image.url] },
  };
}

export default async function JoinPage({ params, searchParams }: Props) {
  const { code } = await params;
  const { from } = await searchParams;
  const school = await getSchoolByCode(code).catch(() => null);
  return <JoinSchool school={school} inviter={typeof from === "string" ? from.slice(0, 8) : null} />;
}
