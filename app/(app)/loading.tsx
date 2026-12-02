import { LoadingLine } from "@/components/titles/loading-line";

// 화면이 넘어가는 동안 보여준다
export default function Loading() {
  return (
    <div className="space-y-3 pt-2">
      <div className="h-7 w-32 animate-pulse rounded-lg bg-slate-100" />
      <div className="h-24 animate-pulse rounded-2xl bg-slate-100" />
      <div className="h-24 animate-pulse rounded-2xl bg-slate-100" />
      <LoadingLine />
    </div>
  );
}
