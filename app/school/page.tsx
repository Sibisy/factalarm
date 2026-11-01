import { SchoolBoard } from "@/components/school-board";

export default function SchoolPage() {
  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-2xl font-bold">우리 학교</h1>
        <p className="mt-1 text-slate-600">우리 학교 친구들이 궁금해한 게시물이에요.</p>
      </section>
      <SchoolBoard />
    </div>
  );
}
