import Link from "next/link";
import { ClaimCard } from "@/components/claim-card";
import { MyClaims } from "@/components/my-claims";
import { NoticeBanner } from "@/components/notice-banner";
import { PushPrompt } from "@/components/push-prompt";
import { SAMPLE_CLAIMS } from "@/lib/sample-claims";

const STEPS = ["게시물 링크를 등록하면", "며칠마다 뉴스를 다시 찾고", "기사가 바뀌면 알려줘요"];

export default function HomePage() {
  return (
    <div className="space-y-8">
      <NoticeBanner />
      <section>
        <h1 className="text-[26px] leading-[1.35] font-bold">
          인스타에서 본 그 소문,
          <br />
          기사로는 어떻게 나왔을까요?
        </h1>
        <p className="mt-2 text-[15px] text-slate-600">
          진짜인지 궁금한 게시물, 기사가 나오면 바로 알려드려요
        </p>
        <ol className="mt-5 space-y-2.5">
          {STEPS.map((step, index) => (
            <li key={step} className="flex items-center gap-3 text-[15px] text-slate-700">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-700">
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
        <Link
          href="/new"
          className="mt-6 flex h-14 items-center justify-center rounded-2xl bg-blue-700 text-[17px] font-semibold text-white active:bg-blue-800"
        >
          링크로 등록하기
        </Link>
      </section>

      <Link
        href="/game"
        className="flex items-center justify-between gap-3 rounded-2xl bg-slate-900 px-5 py-4 text-white active:bg-slate-800"
      >
        <span>
          <span className="block text-[12px] font-semibold text-slate-300">연습하기</span>
          <span className="block text-[18px] font-bold">진실 혹은 거짓</span>
          <span className="block text-[13px] text-slate-300">가짜 게시물을 알아보는 눈 키우기, 3문제</span>
        </span>
        <span aria-hidden className="text-[22px] font-bold">›</span>
      </Link>

      <PushPrompt />

      <section className="space-y-3">
        <h2 className="text-xl font-bold">내 기록</h2>
        <MyClaims />
      </section>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-xl font-bold">예시</h2>
          <p className="text-[13px] text-slate-600">가상 기사로 만든 예시예요</p>
        </div>
        <ul className="divide-y divide-slate-100">
          {SAMPLE_CLAIMS.map((claim) => (
            <li key={claim.id}>
              <ClaimCard
                id={claim.id}
                text={claim.text}
                stage={claim.stage}
                updatedAt={claim.createdAt}
              />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
