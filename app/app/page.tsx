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
import { SectionStack } from "@/components/section-stack";

// 오늘의 문제가 날마다 바뀌어야 해서 요청마다 새로 그린다
export const dynamic = "force-dynamic";

export default function HomePage() {
  // 문장만 보낸다 (정답은 서버에만)
  const today = toPublicCard(GAME_CARDS[dailyIndex(now(), GAME_CARDS.length)]);

  return (
    <div data-panels className="pb-20 @5xl:pb-0">
      <NoticeBanner />
      {/* 섹션마다 흰 판, 사이는 회색 틈 (뉴스 앱처럼). 섹션 안 여백은 모두 같다 (docs/DESIGN.md "간격") */}
      <SectionStack className="@5xl:grid @5xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] @5xl:items-start">
        {/* 폰에서는 order 순서(내 기록 > 오늘의 문제 > 우리 학교 > 예시), 넓은 화면에서는 왼쪽(내 기록·예시)과 오른쪽(문제·학교) 칸 */}
        <div className="panel-group @5xl:col-start-1 @5xl:row-start-1">
          <section className="order-1 space-y-3">
            {/* 알림은 내 기록 소문에 대한 것이라 내 기록 제목 옆에 둔다 */}
            <div className="flex items-center justify-between gap-3">
              <h2 className="type-h2">내 기록</h2>
              <PushPrompt />
            </div>
            <MyClaims />
          </section>

          <section className="order-4 space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 className="type-h2">예시</h2>
              <p className="text-[13px] text-slate-600">
                가상 기사로 만든 예시예요
              </p>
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
        <div className="panel-group @5xl:col-start-2 @5xl:row-start-1">
          <section className="order-2 space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 className="type-h2">오늘의 문제</h2>
              <span className="text-[13px] text-slate-600">진실 혹은 거짓</span>
            </div>
            <Link
              href={`/app/game?first=${today.id}`}
              className="block rounded-2xl bg-slate-100 px-4 py-4 active:bg-slate-200"
            >
              <span className="block text-[12px] font-semibold text-slate-600">
                {today.from}에서 본 글
              </span>
              <span className="mt-1.5 block text-[16px] leading-relaxed font-semibold text-slate-900">
                {today.segments.join("")}
              </span>
              <span className="mt-3 block text-[14px] font-bold text-blue-700">
                진실일까, 거짓일까? 풀어 보기 ›
              </span>
            </Link>
          </section>

          <div className="order-3 empty:hidden">
            <HomeSchool />
          </div>
        </div>
      </SectionStack>
      {/* 앱 홈의 핵심 행동. 아래 메뉴 위 오른쪽에 떠 있어서 스크롤해도 보인다. */}
      <div className="pointer-events-none fixed inset-x-0 @5xl:hidden bottom-[calc(env(safe-area-inset-bottom)+80px)] z-20 mx-auto flex max-w-md justify-end px-5">
        <Link
          href="/app/new"
          aria-label="궁금한 게시물 등록하기"
          className="fa-register pointer-events-auto flex h-14 items-center gap-1.5 rounded-full bg-blue-700 pr-5 pl-4 text-[16px] font-bold text-white shadow-[0_4px_12px_rgba(25,74,166,0.18)] active:bg-blue-800"
        >
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            className="fa-register-plus h-6 w-6"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.4}
            strokeLinecap="round"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
          등록
        </Link>
      </div>
    </div>
  );
}
