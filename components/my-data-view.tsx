"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ACCOUNT_CHANGED, getUsername } from "@/lib/account";
import { refreshHeaderLabel } from "@/lib/account-store";
import { clearProfileCache, ensureProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/client";
import { JudgmentReset } from "./judgment";

const STORED = [
  { label: "아이디", note: "회원가입했을 때만. 비밀번호는 암호로 바꿔서 보관해서 우리도 못 봐요." },
  { label: "닉네임", note: "정했을 때만" },
  { label: "학교 코드", note: "학교에 들어갔을 때만" },
  { label: "올린 소문", note: "게시물 링크와 한 문장. 개인정보는 올리기 전에 가려요." },
  { label: "궁금해요 누른 소문", note: "알림을 보내려고" },
  { label: "내 판단", note: "결과 보기 전에 남긴 내 생각과 고른 수상한 점. 다른 학생에게는 안 보여요." },
  { label: "칭호와 활동 기록", note: "접속한 날, 공유한 횟수처럼 칭호 조건을 세는 기록" },
  { label: "알림 받을 주소", note: "알림을 켰을 때만. 폰 번호가 아니라 브라우저 알림 주소예요." },
  { label: "이의 제기", note: "내가 적은 내용과 근거 링크" },
];

const NOT_STORED = ["실제 이름", "전화번호", "이메일", "생일·나이", "위치", "연락처·친구 목록", "인스타그램 게시물 내용 (링크만 저장)"];

// 내 정보: 무엇을 저장하는지, 누가 보는지, 내려받기, 탈퇴
export function MyDataView() {
  const router = useRouter();
  const [hasAccount, setHasAccount] = useState<boolean | undefined>(undefined);
  const [confirm, setConfirm] = useState("");
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    getUsername()
      .then((name) => setHasAccount(!!name))
      .catch(() => setHasAccount(false));
  }, []);

  async function download() {
    await ensureProfile();
    // 파일로 받기 (화면은 그대로)
    const link = document.createElement("a");
    link.href = "/api/my-data";
    link.download = "factalarm-my-data.json";
    link.click();
  }

  async function removeAll() {
    if (confirm !== "탈퇴") return;
    setWorking(true);
    setMessage(null);
    try {
      await ensureProfile();
      const response = await fetch("/api/my-data", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm }),
      });
      if (!response.ok) throw new Error(String(response.status));
      await createClient().auth.signOut().catch(() => undefined);
      clearProfileCache();
      try {
        window.localStorage.removeItem("factalarm:header-label");
      } catch {
        // 저장소를 못 써도 괜찮다
      }
      window.dispatchEvent(new Event(ACCOUNT_CHANGED));
      refreshHeaderLabel();
      router.replace("/");
    } catch (error) {
      console.error("탈퇴 실패", error);
      setMessage("지우지 못했어요. 조금 있다가 다시 해 주세요.");
      setWorking(false);
    }
  }

  const leaveLabel = hasAccount === false ? "이 폰의 기록 모두 지우기" : "탈퇴하기";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[22px] font-bold">내 정보</h1>
        <p className="mt-1 text-[14px] text-slate-500">팩트알림이 나에 대해 무엇을 저장하고, 누가 볼 수 있는지 정리했어요.</p>
      </div>

      <section className="rounded-2xl border border-slate-100 p-4">
        <h2 className="text-[16px] font-bold">저장하는 것</h2>
        <ul className="mt-2 divide-y divide-slate-100">
          {STORED.map((item) => (
            <li key={item.label} className="py-2.5">
              <p className="text-[15px] font-semibold text-slate-800">{item.label}</p>
              <p className="text-[13px] text-slate-500">{item.note}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl bg-emerald-50 p-4">
        <h2 className="text-[16px] font-bold text-emerald-900">저장하지 않는 것</h2>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {NOT_STORED.map((item) => (
            <li key={item} className="rounded-lg bg-white px-2.5 py-1 text-[13px] font-medium text-emerald-800">
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3 rounded-2xl border border-slate-100 p-4">
        <h2 className="text-[16px] font-bold">누가 볼 수 있나요</h2>
        <div>
          <p className="text-[14px] font-semibold text-slate-800">다른 학생</p>
          <p className="text-[13px] leading-5 text-slate-500">
            소문 문장은 보이지만 누가 올렸는지는 안 보여요. 프로필을 공개하면 랭킹에 닉네임과 대표 칭호, 올린 소문 수만 나와요.
          </p>
        </div>
        <div>
          <p className="text-[14px] font-semibold text-slate-800">관리자</p>
          <p className="text-[13px] leading-5 text-slate-500">
            앱을 운영하고 문제를 막으려고 모든 기록을 볼 수 있어요. 관리자가 한 일은 관리자 활동 기록에 남아요.
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-100 p-4">
        <h2 className="text-[16px] font-bold">내 데이터 내려받기</h2>
        <p className="mt-1 text-[13px] text-slate-500">저장된 내 기록을 파일 하나(JSON)로 받아요.</p>
        <button
          type="button"
          onClick={download}
          className="mt-3 h-12 w-full rounded-xl bg-slate-100 text-[15px] font-semibold text-slate-800 active:bg-slate-200"
        >
          파일로 받기
        </button>
      </section>

      <JudgmentReset />

      <section className="rounded-2xl border border-red-100 bg-red-50/40 p-4">
        <h2 className="text-[16px] font-bold text-red-700">{leaveLabel}</h2>
        <ul className="mt-2 space-y-1 text-[13px] leading-5 text-slate-600">
          {hasAccount !== false && <li>· 아이디와 비밀번호가 지워져서 다시 로그인할 수 없어요.</li>}
          <li>· 닉네임, 학교, 칭호, 궁금해요, 내 판단, 활동 기록, 알림 설정이 지워져요.</li>
          <li>· 내가 올린 소문은 다른 친구들이 궁금해하고 있어서 남아요. 대신 올린 사람 정보가 지워져요.</li>
          <li>· 지우면 되돌릴 수 없어요.</li>
        </ul>
        <label className="mt-3 block">
          <span className="text-[13px] text-slate-600">
            계속하려면 <b>탈퇴</b>라고 적어 주세요
          </span>
          <input
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            autoComplete="off"
            className="mt-1 h-11 w-full rounded-xl border border-red-200 bg-white px-3 text-[15px] outline-none focus:border-red-400"
          />
        </label>
        <button
          type="button"
          disabled={confirm !== "탈퇴" || working}
          onClick={removeAll}
          className="mt-3 h-12 w-full rounded-xl bg-red-600 text-[15px] font-bold text-white disabled:opacity-40"
        >
          {working ? "지우는 중" : leaveLabel}
        </button>
        {message && <p className="mt-2 text-[13px] text-red-600">{message}</p>}
      </section>
    </div>
  );
}
