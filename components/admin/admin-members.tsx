"use client";

import type { AdminMember } from "@/lib/admin-server";
import { formatDate } from "@/lib/format";
import type { MemberFilter } from "./admin-nav";
import { Loading, useAdminData } from "./use-admin-data";

export function AdminMembers({ filter, onClearFilter }: { filter?: MemberFilter; onClearFilter: () => void }) {
  const { state } = useAdminData<AdminMember[]>("/api/admin/members");
  if (state.status !== "ready") return <Loading state={state} />;
  const members = state.data.filter(
    (member) =>
      (!filter?.school || member.schoolCode === filter.school) && (!filter?.push || member.pushEnabled),
  );

  return (
    <div className="space-y-3">
      {filter && (filter.school || filter.push) && (
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-blue-600 px-3 py-1.5 text-[13px] font-semibold text-white">{filter.label}</span>
          <button type="button" onClick={onClearFilter} className="text-[13px] font-semibold text-slate-500 hover:underline">
            걸러보기 지우기
          </button>
        </div>
      )}
      <p className="text-[14px] font-semibold">
        {filter?.school || filter?.push ? `${members.length}명` : `가입한 회원 ${members.length}명`}
        <span className="ml-2 font-normal text-slate-500">가입하지 않고 쓰는 사람은 명단에 없어요.</span>
      </p>
      {members.length === 0 ? (
        <p className="rounded-xl bg-white px-4 py-3 text-[14px] text-slate-600">해당하는 회원이 없어요.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full min-w-[36rem] text-left text-[13px]">
            <thead className="bg-slate-50 text-[12px] text-slate-500">
              <tr>
                <th className="px-4 py-2.5 font-semibold">아이디</th>
                <th className="px-3 py-2.5 font-semibold">닉네임</th>
                <th className="px-3 py-2.5 font-semibold">학교 코드</th>
                <th className="px-3 py-2.5 font-semibold">가입일</th>
                <th className="px-3 py-2.5 font-semibold">알림</th>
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
                  <td className="px-3 py-3">{member.pushEnabled ? "켬" : <span className="text-slate-400">꺼짐</span>}</td>
                  <td className="px-4 py-3 text-right">{member.follows}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
