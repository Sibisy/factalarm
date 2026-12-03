// 불러오는 동안 실제 내용 모양대로 보여주는 자리 (빈 회색 상자 대신)
export function SkeletonBar({ className = "" }: { className?: string }) {
  return <span aria-hidden className={`block animate-pulse rounded-md bg-slate-200/80 ${className}`} />;
}

// 제목 한 줄 + 설명 + (버튼) 모양의 카드
export function SkeletonCard({ lines = 2, button = false }: { lines?: number; button?: boolean }) {
  return (
    <div role="status" aria-label="불러오는 중" className="rounded-2xl bg-slate-100 px-5 py-4">
      <SkeletonBar className="h-4 w-24" />
      <div className="mt-3 space-y-2">
        {Array.from({ length: lines }, (_, index) => (
          <SkeletonBar key={index} className={`h-3.5 ${index === lines - 1 ? "w-2/3" : "w-full"}`} />
        ))}
      </div>
      {button && <SkeletonBar className="mt-4 h-12 w-full rounded-xl" />}
    </div>
  );
}

// 소문 목록(ClaimCard) 모양: 제목 한 줄 + 작은 배지·날짜
export function SkeletonList({ rows = 2 }: { rows?: number }) {
  return (
    <ul role="status" aria-label="불러오는 중" className="divide-y divide-slate-100">
      {Array.from({ length: rows }, (_, index) => (
        <li key={index} className="py-4">
          <SkeletonBar className={`h-4 ${index % 2 ? "w-3/5" : "w-4/5"}`} />
          <div className="mt-2.5 flex gap-1.5">
            <SkeletonBar className="h-4 w-20" />
            <SkeletonBar className="h-4 w-16" />
          </div>
        </li>
      ))}
    </ul>
  );
}
