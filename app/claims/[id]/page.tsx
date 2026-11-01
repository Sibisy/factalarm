import { ClaimDetail } from "@/components/claim-detail";

export default async function ClaimPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ClaimDetail id={id} demoMode={process.env.DEMO_MODE === "true"} />;
}
