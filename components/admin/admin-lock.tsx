import { lockMessage, type AdminRole } from "@/lib/admin-roles";

// 내 관리자 단계로 못 쓰는 메뉴·버튼에 붙이는 자물쇠

export function LockIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={`inline shrink-0 ${className}`} aria-hidden>
      <rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor" />
      <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

// 잠긴 메뉴를 열었을 때 내용 대신 보여준다
export function LockedPanel({ min }: { min: AdminRole }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-6">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        <LockIcon className="h-5 w-5" />
      </span>
      <div>
        <p className="text-[15px] font-bold text-slate-900">{lockMessage(min)}</p>
        <p className="text-[13px] text-slate-500">필요하면 최고 관리자에게 단계를 바꿔 달라고 해 주세요.</p>
      </div>
    </div>
  );
}
