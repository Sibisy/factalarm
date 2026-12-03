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
import { TIER_LABEL } from "@/lib/titles/tiers";
import { TitleEmblem } from "./title-badge";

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
      <RepresentativeCard title={title} />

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

// 대표 칭호 칸 (프로필, 디자인 미리보기에서 같이 쓴다). title이 undefined면 불러오는 중
export function RepresentativeCard({ title }: { title: PublicTitle | null | undefined }) {
  return (
    <Link
      href="/app/titles"
      className="flex items-center gap-4 rounded-2xl bg-slate-900 px-4 py-4 text-white active:bg-slate-800"
    >
      {title === undefined ? (
        <span className="h-14 w-14 shrink-0 animate-pulse rounded-2xl bg-white/10" />
      ) : title ? (
        <TitleEmblem tier={title.tier} name={title.name} size={56} />
      ) : (
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-dashed border-white/20 text-[22px] text-white/30">
          ?
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] text-slate-400">
          대표 칭호{title ? ` · ${TIER_LABEL[title.tier]}` : ""}
        </span>
        {title === undefined ? (
          <span className="mt-1.5 block h-6 w-28 animate-pulse rounded bg-white/10" />
        ) : title ? (
          <>
            <span className="mt-0.5 block truncate text-[22px] leading-7 font-bold">{title.name}</span>
            <span className="block truncate text-[12px] text-slate-400">{title.condition}</span>
          </>
        ) : (
          <span className="mt-0.5 block text-[17px] font-bold text-slate-300">아직 없어요</span>
        )}
      </span>
      <span className="shrink-0 text-[13px] font-semibold text-slate-300">도감 ›</span>
    </Link>
  );
}
