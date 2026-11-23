"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ensureProfile } from "@/lib/auth";
import { profileFormSchema, saveProfile } from "@/lib/community";

export function ProfileForm() {
  const [nickname, setNickname] = useState("");
  const [schoolCode, setSchoolCode] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    ensureProfile()
      .then((profile) => {
        setNickname(profile.nickname ?? "");
        setSchoolCode(profile.school_code ?? "");
      })
      .catch((error) => console.error("프로필 불러오기 실패", error));
  }, []);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    const parsed = profileFormSchema.safeParse({ nickname, schoolCode });
    if (!parsed.success) {
      setMessage(parsed.error.issues[0].message);
      return;
    }

    try {
      await saveProfile(parsed.data.nickname, parsed.data.schoolCode);
      setMessage("저장했어요.");
    } catch (error) {
      console.error("프로필 저장 실패", error);
      setMessage("저장이 안 됐어요. 조금 있다가 다시 해 주세요.");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <label className="block">
        <span className="font-semibold">닉네임 (선택)</span>
        <input
          value={nickname}
          onChange={(event) => setNickname(event.target.value)}
          maxLength={20}
          autoComplete="off"
          className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3"
        />
      </label>
      <label className="block">
        <span className="font-semibold">학교 코드 (선택)</span>
        <input
          value={schoolCode}
          onChange={(event) => setSchoolCode(event.target.value)}
          maxLength={20}
          autoComplete="off"
          className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 uppercase"
        />
        <span className="mt-1 block text-sm text-slate-600">
          같은 코드를 넣은 친구들끼리 게시판을 같이 봐요. 실명이나 전화번호는 적지 마세요.
        </span>
      </label>
      {message && <p className="text-sm text-slate-700">{message}</p>}
      <button type="submit" className="w-full rounded-xl bg-blue-600 py-3 font-bold text-white">
        저장
      </button>
    </form>
  );
}
