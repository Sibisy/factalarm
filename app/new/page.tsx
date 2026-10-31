import { NewClaimForm } from "@/components/new-claim-form";

export default function NewClaimPage() {
  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-2xl font-bold">게시물 등록</h1>
        <p className="mt-1 text-slate-600">정정·반박 보도가 나오면 알려 드릴게요.</p>
      </section>
      <NewClaimForm />
    </div>
  );
}
