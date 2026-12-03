"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ACCOUNT_CHANGED } from "@/lib/account";
import { ensureProfile } from "@/lib/auth";
import { profileFormSchema, saveProfile } from "@/lib/community";
import { BLOCK_MESSAGES, blockReasonOf } from "@/lib/write-guard";
import { SkeletonBar } from "./skeleton";

export function ProfileForm() {
  const [nickname, setNickname] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    ensureProfile()
      .then((profile) => {
        setNickname(profile.nickname ?? "");
      })
      .catch((error) => console.error("프로필 불러오기 실패", error))
      .finally(() => setLoaded(true));
  }, []);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    const parsed = profileFormSchema.safeParse({ nickname });
    if (!parsed.success) {
      setMessage(parsed.error.issues[0].message);
      return;
    }

    try {
      await saveProfile(parsed.data.nickname);
      setMessage("저장했어요.");
      window.dispatchEvent(new Event(ACCOUNT_CHANGED));
    } catch (error) {
      if (!blockReasonOf(error)) console.error("프로필 저장 실패", error);
      // 차단된 사람은 닉네임을 바꿀 수 없다 (DB가 blocked로 막음)
      setMessage(
        blockReasonOf(error) === "blocked" ? BLOCK_MESSAGES.blocked : "저장이 안 됐어요. 조금 있다가 다시 해 주세요.",
      );
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <label className="block">
        <span className="sr-only">닉네임 (선택)</span>
        {!loaded && <SkeletonBar className="h-14 w-full rounded-xl" />}
        <input
          hidden={!loaded}
          value={nickname}
          onChange={(event) => setNickname(event.target.value)}
          maxLength={20}
          placeholder="닉네임 (선택)"
          autoComplete="off"
          className="h-14 w-full rounded-xl bg-slate-100 px-4 text-[16px] outline-none focus:bg-white focus:ring-2 focus:ring-blue-500"
        />
      </label>
      <span className="-mt-2 block text-[13px] text-slate-600">실명이나 전화번호는 적지 마세요.</span>
      {message && <p className="text-sm text-slate-700">{message}</p>}
      <button type="submit" className="h-12 w-full rounded-xl bg-blue-700 text-[15px] font-semibold text-white">
        저장
      </button>
    </form>
  );
}
