import { NewClaimForm } from "@/components/new-claim-form";

export default function NewClaimPage() {
  return (
    <div className="space-y-6">
      <section>
        <h1 className="type-h1">게시물 등록</h1>
        <p className="mt-1 text-slate-600">새 기사가 나오면 알림으로 알려줘요.</p>
      </section>
      <NewClaimForm />
    </div>
  );
}
