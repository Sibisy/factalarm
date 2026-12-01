"use client";

import type { AdminMember } from "@/lib/admin-server";
import { formatDate } from "@/lib/format";
import { Loading, useAdminData } from "./use-admin-data";

export function AdminMembers() {
  const { state } = useAdminData<AdminMember[]>("/api/admin/members");
  if (state.status !== "ready") return <Loading state={state} />;
  const members = state.data;

  if (members.length === 0) {
    return <p className="rounded-xl bg-white px-4 py-3 text-[14px] text-slate-600">아직 가입한 회원이 없어요.</p>;
  }

  return (
    <div className="space-y-3">
      <p className="text-[14px] font-semibold">가입한 회원 {members.length}명</p>
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full min-w-[32rem] text-left text-[13px]">
          <thead className="bg-slate-50 text-[12px] text-slate-500">
            <tr>
              <th className="px-4 py-2.5 font-semibold">아이디</th>
              <th className="px-3 py-2.5 font-semibold">닉네임</th>
              <th className="px-3 py-2.5 font-semibold">학교 코드</th>
              <th className="px-3 py-2.5 font-semibold">가입일</th>
              <th className="px-4 py-2.5 text-right font-semibold">궁금해요</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {members.map((member) => (
              <tr key={member.username}>
                <td className="px-4 py-3 font-semibold">{member.username}</td>
                <td className="px-3 py-3">{member.nickname ?? <span className="text-slate-400">없음</span>}</td>
                <td className="px-3 py-3">{member.schoolCode ?? <span className="text-slate-400">없음</span>}</td>
                <td className="px-3 py-3 whitespace-nowrap">{formatDate(member.joinedAt)}</td>
                <td className="px-4 py-3 text-right">{member.follows}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
