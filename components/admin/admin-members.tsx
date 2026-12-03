"use client";

import { useState } from "react";
import { z } from "zod";
import { ADMIN_ROLES, lockMessage, ROLE_LABEL, type AdminRole } from "@/lib/admin-roles";
import type { AdminMember } from "@/lib/admin-server";
import { formatDate } from "@/lib/format";
import { LockIcon } from "./admin-lock";
import type { MemberFilter } from "./admin-nav";
import { BlockButton } from "./block-button";
import { adminPost, Loading, useAdminData } from "./use-admin-data";

const ROLE_BADGE: Record<AdminRole, string> = {
  super: "bg-blue-700 text-white",
  general: "bg-blue-100 text-blue-800",
  sub: "bg-slate-200 text-slate-700",
};

async function postRole(profileId: string, role: AdminRole | null): Promise<string | null> {
  const response = await fetch(`/api/admin/members/${profileId}/role`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role }),
  });
  if (response.ok) return null;
  const parsed = z.object({ message: z.string() }).safeParse(await response.json().catch(() => null));
  return parsed.success ? parsed.data.message : "바꾸지 못했어요. 조금 있다가 다시 해 주세요.";
}

// 관리자 단계 고르기 (최고 관리자만). 바꾸면 관리자 칭호도 단계에 맞춰 바뀐다.
function RolePicker({ member, onChanged }: { member: AdminMember; onChanged: (message: string) => void }) {
  const [working, setWorking] = useState(false);

  async function change(value: string) {
    const role = value === "none" ? null : z.enum(ADMIN_ROLES).parse(value);
    if (role === member.role) return;
    setWorking(true);
    const error = await postRole(member.profileId, role);
    setWorking(false);
    onChanged(
      error ?? (role ? `${member.username}님을 ${ROLE_LABEL[role]}로 바꿨어요. 칭호도 같이 바뀌어요.` : `${member.username}님의 관리자를 해제했어요.`),
    );
  }

  return (
    <select
      aria-label={`${member.username} 관리자 단계`}
      value={member.role ?? "none"}
      disabled={working}
      onChange={(event) => change(event.target.value)}
      className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-[12px] font-semibold text-slate-700 disabled:opacity-50"
    >
      <option value="none">관리자 아님</option>
      {ADMIN_ROLES.map((role) => (
        <option key={role} value={role}>
          {ROLE_LABEL[role]}
        </option>
      ))}
    </select>
  );
}

function RoleBadge({ role }: { role: AdminRole | null }) {
  if (!role) return <span className="text-slate-400">아님</span>;
  return <span className={`rounded-md px-2 py-0.5 text-[12px] font-semibold ${ROLE_BADGE[role]}`}>{ROLE_LABEL[role]}</span>;
}

// 부적절한 닉네임 지우기 (일반 관리자 이상). 지우면 랭킹에 "익명의 팩트러"로 보인다.
function ClearNicknameButton({
  profileId,
  canModerate,
  onDone,
}: {
  profileId: string;
  canModerate: boolean;
  onDone: (message: string) => void;
}) {
  const [working, setWorking] = useState(false);
  return (
    <button
      type="button"
      disabled={!canModerate || working}
      title={canModerate ? undefined : lockMessage("general")}
      onClick={async () => {
        setWorking(true);
        const ok = await adminPost("/api/admin/users/nickname", { profileId }).catch(() => false);
        setWorking(false);
        onDone(ok ? "닉네임을 지웠어요. 랭킹에는 익명의 팩트러로 보여요." : "안 됐어요. 조금 있다가 다시 해 주세요.");
      }}
      className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-[12px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
    >
      {!canModerate && <LockIcon className="mr-1 h-3 w-3" />}
      닉네임 지우기
    </button>
  );
}

export function AdminMembers({
  isSuper,
  canModerate,
  filter,
  onClearFilter,
}: {
  isSuper: boolean;
  canModerate: boolean;
  filter?: MemberFilter;
  onClearFilter: () => void;
}) {
  const { state, reload } = useAdminData<AdminMember[]>("/api/admin/members");
  const [message, setMessage] = useState<string | null>(null);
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
      <p className="flex items-center gap-1.5 text-[13px] text-slate-500">
        {isSuper ? (
          "관리자 칸에서 단계를 바꾸면 관리자 칭호도 같이 바뀌고, 그 사람에게 임명 알림이 가요."
        ) : (
          <>
            <LockIcon /> 관리자 임명은 {lockMessage("super")}
          </>
        )}
      </p>
      {message && <p className="rounded-xl bg-white px-4 py-3 text-[14px] text-slate-700">{message}</p>}
      {members.length === 0 ? (
        <p className="rounded-xl bg-white px-4 py-3 text-[14px] text-slate-600">해당하는 회원이 없어요.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full min-w-[42rem] text-left text-[13px]">
            <thead className="bg-slate-50 text-[12px] text-slate-500">
              <tr>
                <th className="px-4 py-2.5 font-semibold">아이디</th>
                <th className="px-3 py-2.5 font-semibold">닉네임</th>
                <th className="px-3 py-2.5 font-semibold">학교 코드</th>
                <th className="px-3 py-2.5 font-semibold">가입일</th>
                <th className="px-3 py-2.5 font-semibold">알림</th>
                <th className="px-3 py-2.5 font-semibold">관리자</th>
                <th className="px-3 py-2.5 text-right font-semibold">궁금해요</th>
                <th className="px-4 py-2.5 font-semibold">관리</th>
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
                  <td className="px-3 py-3">
                    {isSuper ? (
                      <RolePicker
                        member={member}
                        onChanged={(text) => {
                          setMessage(text);
                          reload();
                        }}
                      />
                    ) : (
                      <RoleBadge role={member.role} />
                    )}
                  </td>
                  <td className="px-3 py-3 text-right">{member.follows}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {member.nickname && (
                        <ClearNicknameButton
                          profileId={member.profileId}
                          canModerate={canModerate}
                          onDone={(text) => {
                            setMessage(text);
                            reload();
                          }}
                        />
                      )}
                      {!member.role && (
                        <BlockButton
                          target={{ profileId: member.profileId }}
                          blocked={member.blocked}
                          canModerate={canModerate}
                          onDone={(text) => {
                            setMessage(text);
                            reload();
                          }}
                        />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
