"use client";

import type { AdminAction } from "@/lib/admin-server";
import { Loading, useAdminData } from "./use-admin-data";

// 관리자 홈의 최근 활동도 이 문구를 같이 쓴다
export const ACTION_LABELS: Record<string, string> = {
  claim_hide: "소문 숨김",
  claim_show: "소문 다시 보이기",
  claim_mark_test: "테스트로 표시",
  claim_unmark_test: "테스트 표시 해제",
  claim_recheck: "다시 검색",
  dispute_status: "이의 제기 상태 변경",
  notice: "공지 변경",
  stats_since: "통계 기준일 변경",
  export_claims: "소문 목록 내려받기",
  title_grant: "칭호 주기",
  title_revoke: "칭호 빼앗기",
  title_reset: "칭호 초기화",
  admin_role_set: "관리자 임명",
  admin_role_clear: "관리자 해제",
  school_rename: "학교 이름 바꿈",
  school_mark_test: "학교 테스트로 표시",
  school_unmark_test: "학교 테스트 표시 해제",
  school_hide: "학교 숨김",
  school_show: "학교 다시 보이기",
  school_delete: "학교 지움",
  user_block: "사용자 차단",
  user_unblock: "사용자 차단 풀기",
  nickname_clear: "닉네임 지움",
  controls_change: "통제 설정 바꿈",
};

const STATUS_LABELS: Record<string, string> = { open: "새로 들어옴", reviewed: "확인함", closed: "처리 끝" };

const PAUSE_NAMES: Record<string, string> = {
  claims: "소문 등록",
  schools: "학교 만들기",
  disputes: "이의 제기",
  evidence: "근거 기사",
  signup: "회원가입",
};

// 통제 설정 기록을 "소문 등록 멈춤, 하루 제한 소문 등록 5"처럼 풀어 쓴다
function describeControls(detail: Record<string, unknown>): string {
  const parts: string[] = [];
  for (const [key, value] of Object.entries((detail.pauses ?? {}) as Record<string, boolean>)) {
    parts.push(`${PAUSE_NAMES[key] ?? key} ${value ? "멈춤" : "다시 켬"}`);
  }
  for (const [key, value] of Object.entries((detail.limits ?? {}) as Record<string, number>)) {
    parts.push(`하루 제한 ${PAUSE_NAMES[key] ?? key} ${value}`);
  }
  if (detail.demoPanel) parts.push(`시연 패널 ${detail.demoPanel === "admins" ? "관리자만" : "모두"}`);
  return parts.join(", ");
}

function describe({ action, target, detail, titleNames }: AdminAction): string | null {
  if (titleNames.length > 0) {
    // 칭호 관리에서 여러 명에게 한 기록만 사람 수가 있다 (회원별 기록의 count는 칭호 개수)
    const count = Array.isArray(detail?.profileIds) ? ` · ${detail.profileIds.length}명` : "";
    return `${titleNames.join(", ")}${count}`;
  }
  if (action === "dispute_status" && typeof detail?.status === "string") return STATUS_LABELS[detail.status] ?? null;
  if (action === "notice") return typeof detail?.value === "string" && detail.value ? detail.value : "공지 내림";
  if (action === "stats_since" && typeof detail?.value === "string") return detail.value.slice(0, 10);
  if (action === "export_claims" && typeof detail?.rows === "number") return `${detail.rows}줄`;
  if (action === "school_rename" && typeof detail?.value === "string") return `${target} → ${detail.value}`;
  if (action === "school_delete" && typeof detail?.moved === "number") return `${target} · 학생 ${detail.moved}명 학교 없음`;
  if (action.startsWith("school_")) return target;
  if (action === "user_block") return `${target?.slice(0, 8) ?? ""}${typeof detail?.reason === "string" ? ` · ${detail.reason}` : ""}`;
  if (action === "controls_change" && detail) return describeControls(detail);
  return target ? `대상 ${target.slice(0, 8)}` : null;
}

function formatTime(value: string): string {
  return new Date(value).toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AdminActions() {
  const { state } = useAdminData<AdminAction[]>("/api/admin/actions");
  if (state.status !== "ready") return <Loading state={state} />;
  if (state.data.length === 0) {
    return <p className="rounded-xl bg-white px-4 py-3 text-[14px] text-slate-600">아직 기록이 없어요.</p>;
  }

  return (
    <>
      {/* 폰: 표가 옆으로 잘리지 않게 한 줄씩 */}
      <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white md:hidden">
        {state.data.map((row) => (
          <li key={row.id} className="px-4 py-3">
            <p className="text-[12px] text-slate-500">
              {formatTime(row.created_at)} · <b className="text-slate-700">{row.adminName ?? "알 수 없음"}</b>
            </p>
            <p className="mt-0.5 text-[14px] font-semibold">{ACTION_LABELS[row.action] ?? row.action}</p>
            {describe(row) && <p className="mt-0.5 text-[13px] break-all text-slate-600">{describe(row)}</p>}
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white md:block">
        <table className="w-full min-w-[34rem] text-left text-[13px]">
          <thead className="bg-slate-50 text-[12px] text-slate-500">
            <tr>
              <th className="px-4 py-2.5 font-semibold">언제</th>
              <th className="px-3 py-2.5 font-semibold">누가</th>
              <th className="px-3 py-2.5 font-semibold">무엇을</th>
              <th className="px-4 py-2.5 font-semibold">내용</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {state.data.map((row) => (
              <tr key={row.id}>
                <td className="px-4 py-3 whitespace-nowrap text-slate-500">{formatTime(row.created_at)}</td>
                <td className="px-3 py-3 font-semibold">{row.adminName ?? "알 수 없음"}</td>
                <td className="px-3 py-3 whitespace-nowrap">{ACTION_LABELS[row.action] ?? row.action}</td>
                <td className="max-w-xs truncate px-4 py-3 text-slate-600">{describe(row) ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
