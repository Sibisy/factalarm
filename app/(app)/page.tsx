import Link from "next/link";
import { ClaimCard } from "@/components/claim-card";
import { MyClaims } from "@/components/my-claims";
import { NoticeBanner } from "@/components/notice-banner";
import { PushPrompt } from "@/components/push-prompt";
import { HomeSchool } from "@/components/home-school";
import { now } from "@/lib/clock";
import { GAME_CARDS, toPublicCard } from "@/lib/game/cards";
import { dailyIndex } from "@/lib/game/score";
import { SAMPLE_CLAIMS } from "@/lib/sample-claims";

// 오늘의 문제가 날마다 바뀌어야 해서 요청마다 새로 그린다
export const dynamic = "force-dynamic";

const STEPS = ["게시물 링크를 등록하면", "며칠마다 뉴스를 다시 찾고", "기사가 바뀌면 알려줘요"];

export default function HomePage() {
  // 문장만 보낸다 (정답은 서버에만)
  const today = toPublicCard(GAME_CARDS[dailyIndex(now(), GAME_CARDS.length)]);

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

      <section className="space-y-2">
        <div className="flex items-baseline justify-between">
          <h2 className="text-xl font-bold">오늘의 문제</h2>
          <span className="text-[13px] text-slate-600">진실 혹은 거짓</span>
        </div>
        <Link href={`/game?first=${today.id}`} className="block rounded-2xl bg-slate-100 px-4 py-4 active:bg-slate-200">
          <span className="block text-[12px] font-semibold text-slate-600">{today.from}에서 본 글</span>
          <span className="mt-1.5 block text-[16px] leading-relaxed font-semibold text-slate-900">
            {today.segments.join("")}
          </span>
          <span className="mt-3 block text-[14px] font-bold text-blue-700">진실일까, 거짓일까? 풀어 보기 ›</span>
        </Link>
      </section>

      <HomeSchool />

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
