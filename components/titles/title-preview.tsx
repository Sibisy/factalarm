"use client";

import { useState } from "react";
import { TIER_LABEL, showsToast } from "@/lib/titles/tiers";
import { TitleBadge, TitleBadges, TitleEmblem, type EmblemLook, type TitleView } from "./title-badge";
import { TitleToast } from "./title-toast";
import { RepresentativeCard } from "./profile-titles";

// 등급마다 하나씩 보여줄 칭호 (docs/TITLES.md)
const SAMPLES: TitleView[] = [
  { id: "member", name: "회원", tier: "bronze", condition: "회원가입하고 처음 로그인하기" },
  { id: "owl", name: "올빼미", tier: "silver", condition: "밤 12시~새벽 5시에 소문 상세 화면 열기" },
  { id: "school-first", name: "전교1등", tier: "gold", condition: "내가 올린 소문이 우리 학교 TOP 5에서 1위 하기" },
  { id: "hot-story", name: "화제작", tier: "platinum", condition: "내가 올린 소문 하나가 궁금해요 20개 받기" },
  { id: "wildfire", name: "들불", tier: "diamond", condition: "내가 올린 소문 하나가 궁금해요 100개 받기" },
  { id: "last-chapter", name: "마지막 장", tier: "special", condition: "모든 칭호 모으기" },
];

const ADMINS: TitleView[] = [
  { id: "super-admin", name: "최고 관리자", tier: "admin" },
  { id: "admin", name: "일반 관리자", tier: "admin" },
  { id: "sub-admin", name: "서브 관리자", tier: "admin" },
];

const LOOKS: { value: EmblemLook; label: string }[] = [
  { value: "facet", label: "보석" },
];

export function TitlePreview() {
  const [look, setLook] = useState<EmblemLook>("facet");
  const [toast, setToast] = useState<{ key: number; title: TitleView } | null>(null);

  return (
    <div className="space-y-4 pb-8">
      <div>
        <h1 className="text-[22px] font-bold text-slate-900">칭호 디자인 미리보기</h1>
        <p className="mt-1 text-[14px] text-slate-500">시안을 바꿔 가며 비교하고, &lsquo;알림 보기&rsquo;로 칭호를 얻을 때 모습을 확인해요.</p>
      </div>

      <div className={`${LOOKS.length > 1 ? "grid" : "hidden"} grid-cols-4 gap-1 rounded-xl bg-slate-200/70 p-1`}>
        {LOOKS.map((l) => (
          <button
            key={l.value}
            type="button"
            onClick={() => setLook(l.value)}
            className={`rounded-lg py-2 text-[14px] font-semibold ${
              look === l.value ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
            }`}
          >
            {l.label}
          </button>
        ))}
      </div>

      <section className="rounded-2xl bg-white p-4">
        <div className="grid grid-cols-6 items-end gap-1">
          {SAMPLES.map((t) => (
            <div key={t.id} className="flex flex-col items-center gap-1">
              <TitleEmblem tier={t.tier} look={look} size={48} />
              <span className="text-[11px] font-semibold text-slate-400">{TIER_LABEL[t.tier]}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        {SAMPLES.map((t) => (
          <div key={t.id} id={`title-${t.id}`} className="flex scroll-mt-20 items-center gap-3 rounded-2xl bg-white p-4">
            <TitleEmblem tier={t.tier} look={look} size={44} />
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-semibold text-slate-400">{TIER_LABEL[t.tier]}</p>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <TitleBadge title={t} size="md" look={look} />
                <TitleBadge title={t} look={look} />
              </div>
              {t.condition && <p className="mt-1 text-[12.5px] text-slate-500">{t.condition}</p>}
            </div>
            {showsToast(t.tier) && (
              <button
                type="button"
                onClick={() => setToast({ key: Date.now(), title: t })}
                className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1.5 text-[13px] font-semibold text-slate-700 active:bg-slate-200"
              >
                알림 보기
              </button>
            )}
          </div>
        ))}
        <div className="rounded-2xl bg-white p-4">
          <p className="text-[12px] font-semibold text-slate-400">관리자 (위 점 수 = 단계)</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            {ADMINS.map((a) => (
              <div key={a.id} className="flex items-center gap-1.5">
                <TitleEmblem tier="admin" name={a.name} look={look} size={36} />
                <TitleBadge title={a} look={look} />
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setToast({ key: Date.now(), title: ADMINS[0] })}
            className="mt-3 rounded-lg bg-slate-100 px-2.5 py-1.5 text-[13px] font-semibold text-slate-700 active:bg-slate-200"
          >
            임명 알림 보기
          </button>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl bg-white p-4">
        <h2 className="text-[16px] font-bold text-slate-900">프로필 대표 칭호</h2>
        <RepresentativeCard title={{ ...SAMPLES[2], condition: SAMPLES[2].condition ?? "" }} />
        <RepresentativeCard title={null} />
      </section>

      <section className="space-y-2 rounded-2xl bg-white p-4">
        <h2 className="text-[16px] font-bold text-slate-900">머리글에 달았을 때</h2>
        <HeaderSample label="일반 사용자">
          <TitleBadges titles={[SAMPLES[3]]} look={look} />
        </HeaderSample>
        <HeaderSample label="관리자 (칭호 2개)">
          <TitleBadges titles={[ADMINS[0], SAMPLES[2]]} look={look} />
        </HeaderSample>
        <HeaderSample label="관리자 (자리가 좁을 때)" narrow>
          <TitleBadges titles={[ADMINS[0], SAMPLES[2]]} look={look} compact />
        </HeaderSample>
      </section>

      <section className="space-y-2 rounded-2xl bg-white p-4">
        <h2 className="text-[16px] font-bold text-slate-900">숨은 칭호 (아직 못 땄을 때)</h2>
        <div className="flex items-center gap-3 opacity-50 grayscale">
          <TitleEmblem tier="silver" look={look} size={44} />
          <div>
            <TitleBadge title={{ name: "", tier: "silver" }} size="md" look={look} hidden />
            <p className="mt-1 text-[12.5px] text-slate-500">???</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5 pt-1">
          {SAMPLES.filter((t) => t.tier !== "diamond" && t.tier !== "special").map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setToast({ key: Date.now(), title: { ...t, hidden: true } })}
              className="rounded-lg bg-slate-900 px-2.5 py-1.5 text-[13px] font-semibold text-white active:bg-slate-700"
            >
              숨은 {TIER_LABEL[t.tier]} 알림 보기
            </button>
          ))}
        </div>
      </section>

      {toast && (
        <TitleToast
          key={toast.key}
          title={toast.title}
          look={look}
          href={`#title-${toast.title.id}`}
          onDone={() => setToast(null)}
        />
      )}
    </div>
  );
}

function HeaderSample({ label, narrow, children }: { label: string; narrow?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1 text-[12px] text-slate-400">{label}</p>
      <div
        className={`flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2.5 ${
          narrow ? "max-w-[270px]" : ""
        }`}
      >
        <span className="shrink-0 text-[17px] font-bold text-slate-900">팩트알림</span>
        <span className="flex min-w-0 items-center gap-1.5">
          {children}
          <span className="shrink-0 rounded-lg bg-blue-50 px-2.5 py-1 text-[13px] font-semibold text-blue-700">팩트러님</span>
        </span>
      </div>
    </div>
  );
}
