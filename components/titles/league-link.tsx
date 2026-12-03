import Link from "next/link";

// 학교 대항전 바로가기 (랭킹, 우리 학교 화면)
export function LeagueLink() {
  return (
    <Link
      href="/app/league"
      className="flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-slate-900 to-indigo-950 px-4 py-3.5 text-white active:opacity-90"
    >
      <span>
        <span className="block text-[11px] font-semibold tracking-wider text-amber-300">SCHOOL LEAGUE</span>
        <span className="block text-[16px] font-bold">이번 달 학교 대항전</span>
      </span>
      <span className="shrink-0 text-[13px] font-semibold text-slate-300">순위 보기 ›</span>
    </Link>
  );
}
