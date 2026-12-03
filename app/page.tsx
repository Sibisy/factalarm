import Image from "next/image";
import Link from "next/link";
import { ClaimCard } from "@/components/claim-card";
import { StageIcon } from "@/components/stage-icon";
import { SAMPLE_CLAIMS } from "@/lib/sample-claims";
import { getStageText, type Stage } from "@/lib/stage-labels";

// 소개(홍보) 페이지. 앱을 써 본 사람은 proxy.ts가 바로 /app으로 보낸다.
export const metadata = {
  title: "팩트알림 · 인스타에서 본 소문, 기사로 확인",
};

const STEPS = [
  { title: "게시물 링크를 등록하면", body: "진짜인지 궁금한 인스타 게시물 링크와 궁금한 점을 한 문장으로 적어요." },
  { title: "며칠마다 뉴스를 다시 찾고", body: "첫 주는 매일, 한 달까지는 이틀마다, 그 뒤로는 일주일마다 새 기사를 다시 찾아봐요." },
  { title: "기사가 바뀌면 알려줘요", body: "반박이나 공식 발표가 나오면 바로 알림을 보내요." },
];

// 판단은 AI가 아니라 기사 수와 출처로 정한다. 실제 단계 문구만 보여준다.
const STAGE_EXAMPLES: { stage: Stage; body: string }[] = [
  { stage: "CHECKING", body: "아직 기사를 찾는 중이에요." },
  { stage: "REFUTED_MULTI", body: "서로 다른 언론 여러 곳이 아니라고 보도했어요." },
  { stage: "OFFICIAL_REFUTED", body: "당사자나 공식 기관이 직접 아니라고 밝혔어요." },
  { stage: "MIXED", body: "맞다는 기사와 아니라는 기사가 같이 있어요." },
];

const START =
  "flex h-14 items-center justify-center rounded-2xl bg-blue-700 text-[17px] font-bold text-white active:bg-blue-800";

export default function LandingPage() {
  return (
    <div className="mx-auto min-h-dvh max-w-md bg-white">
      <header className="flex h-14 items-center justify-between px-5">
        <span className="flex items-center gap-2">
          <Image src="/icons/icon-192.png" alt="" width={28} height={28} className="rounded-lg" priority />
          <span className="text-lg font-bold">팩트알림</span>
        </span>
        <Link href="/app" className="rounded-lg px-3 py-1.5 text-[14px] font-semibold text-blue-700 active:bg-blue-50">
          앱 열기
        </Link>
      </header>

      <main className="px-5 pb-12">
        <section className="pt-8 pb-10">
          <h1 className="type-display text-slate-900">
            인스타에서 본 그 소문,
            <br />
            기사로는 어떻게 나왔을까요?
          </h1>
          <p className="mt-3 text-[16px] text-slate-600">진짜인지 궁금한 게시물, 기사가 나오면 바로 알려드려요.</p>
          <Link href="/app" className={`mt-8 ${START}`}>
            시작하기
          </Link>
          <p className="mt-3 text-center text-[13px] text-slate-500">가입 없이 바로 쓸 수 있어요</p>
        </section>

        <section className="border-t border-slate-100 py-10">
          <h2 className="type-h2 text-slate-900">이렇게 알려줘요</h2>
          <ol className="mt-5 space-y-5">
            {STEPS.map(({ title, body }, index) => (
              <li key={title} className="flex gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-700 text-[14px] font-bold text-white">
                  {index + 1}
                </span>
                <div>
                  <p className="type-h3 text-slate-900">{title}</p>
                  <p className="mt-0.5 text-[14px] text-slate-600">{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="border-t border-slate-100 py-10">
          <h2 className="type-h2 text-slate-900">결과는 아이콘으로 보여요</h2>
          <p className="mt-1 text-[14px] text-slate-600">AI가 진짜·가짜를 정하지 않아요. 어떤 기사가 몇 곳에서 나왔는지로 단계를 나눠요.</p>
          <ul className="mt-5 space-y-3">
            {STAGE_EXAMPLES.map(({ stage, body }) => (
              <li key={stage} className="flex items-center gap-3.5 rounded-2xl border border-slate-200 px-4 py-3.5">
                <StageIcon stage={stage} />
                <div>
                  <p className="type-h3 text-slate-900">{getStageText(stage)}</p>
                  <p className="text-[13px] text-slate-600">{body}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="border-t border-slate-100 py-10">
          <h2 className="type-h2 text-slate-900">예시로 먼저 보기</h2>
          <p className="mt-1 text-[14px] text-slate-600">가상 기사로 만든 예시예요.</p>
          <ul className="mt-4 divide-y divide-slate-100">
            {SAMPLE_CLAIMS.map((claim) => (
              <li key={claim.id}>
                <ClaimCard id={claim.id} text={claim.text} stage={claim.stage} updatedAt={claim.createdAt} />
              </li>
            ))}
          </ul>
        </section>

        <section className="border-t border-slate-100 py-10">
          <h2 className="type-h2 text-slate-900">친구들과 같이 해요</h2>
          <ul className="mt-4 space-y-2 text-[15px] text-slate-700">
            <li>매일 바뀌는 진실 혹은 거짓 문제</li>
            <li>학교 코드로 모여서 학교 대항전</li>
            <li>확인할수록 모이는 칭호</li>
          </ul>
          <Link href="/app" className={`mt-8 ${START}`}>
            시작하기
          </Link>
        </section>
      </main>
    </div>
  );
}
