"use client";

import type { AdminMember } from "@/lib/admin-server";
import { formatDate } from "@/lib/format";
import { Loading, useAdminData } from "./use-admin-data";

export function AdminMembers() {
  const { state } = useAdminData<AdminMember[]>("/api/admin/members");
  if (state.status !== "ready") return <Loading state={state} />;
  const members = state.data;

  return (
    <div className="space-y-3">
      <p className="text-[14px] text-slate-600">
        가입한 회원 {members.length}명. 우리가 가진 정보는 아이디, 닉네임, 학교 코드뿐이에요.
      </p>
      {members.length === 0 ? (
        <p className="rounded-xl bg-slate-100 px-4 py-3 text-[14px] text-slate-600">아직 가입한 회원이 없어요.</p>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200">
          {members.map((member) => (
            <li key={member.username} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-[15px] font-semibold">{member.username}</p>
                <p className="truncate text-[12px] text-slate-500">
                  {member.nickname ?? "닉네임 없음"} · {member.schoolCode ?? "학교 코드 없음"}
                </p>
              </div>
              <div className="shrink-0 text-right text-[12px] text-slate-500">
                <p>{formatDate(member.joinedAt)} 가입</p>
                <p>궁금해요 {member.follows}개</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
