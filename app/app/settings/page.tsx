import Link from "next/link";
import type { ReactNode } from "react";

// 설정 1단계: 메뉴만 보여주고, 누르면 2단계 화면(/app/settings/...)으로 넘어간다.
// 불러올 내용이 없어서 바로 그려진다.

type Row = { href: string; label: string; hint: string; icon: ReactNode };

const ICON = {
  account: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </>
  ),
  school: (
    <>
      <path d="M3 21h18" />
      <path d="M5 21V11l7-4 7 4v10" />
      <path d="M10 21v-5h4v5" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3z" />
      <path d="M9 12l2 2 4-4" />
    </>
  ),
  data: (
    <>
      <ellipse cx="12" cy="6" rx="7" ry="3" />
      <path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6" />
      <path d="M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" />
    </>
  ),
};

// 항목이 하나뿐인 메뉴는 따로 두지 않고 가까운 메뉴에 합친다
const ROWS: Row[] = [
  {
    href: "/app/settings/account",
    label: "계정",
    hint: "로그인 · 닉네임 · 기록 옮기기",
    icon: ICON.account,
  },
  {
    href: "/app/settings/school",
    label: "우리 학교",
    hint: "학교 코드 · 친구 초대",
    icon: ICON.school,
  },
  {
    href: "/app/settings/privacy",
    label: "알림·사생활 보호",
    hint: "알림 · 소문 가리기 · 앱 잠금",
    icon: ICON.shield,
  },
  {
    href: "/app/my-data",
    label: "내 정보",
    hint: "저장하는 정보 · 내려받기 · 탈퇴",
    icon: ICON.data,
  },
];

export default function SettingsPage() {
  return (
    <div className="space-y-7">
      <h1 className="type-h1">설정</h1>
      <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-slate-50">
        {ROWS.map(({ href, label, hint, icon }) => (
          <li key={href}>
            <Link
              href={href}
              className="flex items-center gap-3.5 px-4 py-3.5 active:bg-slate-100"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-blue-700">
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.9}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {icon}
                </svg>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-semibold text-slate-900">
                  {label}
                </span>
                <span className="block truncate text-[13px] text-slate-500">
                  {hint}
                </span>
              </span>
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                className="h-5 w-5 shrink-0 text-slate-300"
              >
                <path
                  d="M9 6l6 6-6 6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </Link>
          </li>
        ))}
      </ul>
      {/* 다른 앱들처럼 맨 아래에 작게 둔다. 관리자만 들어갈 수 있다. */}
      <div className="pt-2 text-center">
        <Link
          href="/admin"
          className="text-[13px] font-medium text-slate-500 underline-offset-2 hover:underline"
        >
          관리자 로그인
        </Link>
      </div>
    </div>
  );
}
