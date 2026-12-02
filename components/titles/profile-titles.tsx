"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  getEquippedTitle,
  getProfilePublic,
  setProfilePublic,
  TITLES_CHANGED,
  type PublicTitle,
} from "@/lib/titles/client";
import { TitleBadge } from "./title-badge";

// 프로필 화면의 칭호 칸: 대표 칭호, 칭호 도감 바로가기, 프로필 공개 설정
export function ProfileTitles() {
  const [title, setTitle] = useState<PublicTitle | null | undefined>(undefined);
  const [isPublic, setIsPublic] = useState<boolean | undefined>(undefined);
  const [working, setWorking] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = () => {
      getEquippedTitle()
        .then((t) => alive && setTitle(t))
        .catch(() => alive && setTitle(null));
    };
    load();
    getProfilePublic()
      .then((v) => alive && setIsPublic(v))
      .catch(() => alive && setIsPublic(false));
    window.addEventListener(TITLES_CHANGED, load);
    return () => {
      alive = false;
      window.removeEventListener(TITLES_CHANGED, load);
    };
  }, []);

  async function togglePublic() {
    if (isPublic === undefined) return;
    setWorking(true);
    try {
      setIsPublic(await setProfilePublic(!isPublic));
    } catch (error) {
      console.error("프로필 공개 바꾸기 실패", error);
    } finally {
      setWorking(false);
    }
  }

  return (
    <section className="space-y-2">
      <Link
        href="/titles"
        className="flex items-center justify-between gap-3 rounded-2xl bg-slate-900 px-4 py-3.5 text-white active:bg-slate-800"
      >
        <span className="min-w-0">
          <span className="block text-[13px] text-slate-400">대표 칭호</span>
          <span className="mt-1 block min-h-5">
            {title === undefined ? (
              <span className="inline-block h-4 w-20 animate-pulse rounded bg-white/10" />
            ) : title ? (
              <TitleBadge title={title} size="md" />
            ) : (
              <span className="text-[14px] text-slate-300">아직 없어요</span>
            )}
          </span>
        </span>
        <span className="shrink-0 text-[14px] font-semibold">칭호 도감 ›</span>
      </Link>

      <div className="flex items-start justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-3.5">
        <div className="min-w-0">
          <p className="text-[15px] font-semibold text-slate-800">프로필 공개</p>
          <p className="mt-0.5 text-[13px] leading-5 text-slate-500">
            켜면 랭킹에 닉네임과 대표 칭호가 나와요. 어떤 소문을 올렸는지는 아무에게도 안 보여요.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={!!isPublic}
          aria-label="프로필 공개"
          disabled={working || isPublic === undefined}
          onClick={togglePublic}
          className={`relative mt-1 h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-50 ${
            isPublic ? "bg-blue-600" : "bg-slate-300"
          }`}
        >
          <span
            className={`absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${
              isPublic ? "translate-x-5" : ""
            }`}
          />
        </button>
      </div>
    </section>
  );
}
