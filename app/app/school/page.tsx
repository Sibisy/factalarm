import { SchoolBoard } from "@/components/school-board";
import { LeagueLink } from "@/components/titles/league-link";

export default function SchoolPage() {
  return (
    <div data-panels className="space-y-6">
      <section>
        <h1 className="type-h1">우리 학교</h1>
        <p className="mt-1 text-slate-600">우리 학교에서 많이 궁금해한 소문이에요.</p>
      </section>
      <LeagueLink />
      <SchoolBoard />
    </div>
  );
}
