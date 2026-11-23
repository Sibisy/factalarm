import Link from "next/link";
import { ClaimCard } from "@/components/claim-card";
import { MyClaims } from "@/components/my-claims";
import { PushPrompt } from "@/components/push-prompt";
import { SAMPLE_CLAIMS } from "@/lib/sample-claims";

export default function HomePage() {
  return (
    <div className="space-y-6">
      <section>
        <p className="font-serif text-[1.7rem] font-black leading-tight">
          인스타에서 본 소문,
          <br />
          뉴스가 어떻게 말하는지
          <br />
          끝까지 따라가 줄게
        </p>
        <ol className="mt-4 grid grid-cols-3 divide-x divide-slate-900 border-y border-slate-900 text-sm">
          <li className="px-2 py-2">
            <span className="block font-serif text-lg font-black">1</span>
            게시물 링크 등록
          </li>
          <li className="px-2 py-2">
            <span className="block font-serif text-lg font-black">2</span>
            정해진 날마다 뉴스 다시 찾기
          </li>
          <li className="px-2 py-2">
            <span className="block font-serif text-lg font-black">3</span>
            보도가 바뀌면 알림
          </li>
        </ol>
      </section>

      <section>
        <h1 className="text-2xl font-bold">내 기록</h1>
        <p className="mt-1 text-slate-600">내가 등록한 소문이 여기 모여요.</p>
      </section>

      <Link
        href="/new"
        className="block rounded-xl bg-slate-900 py-4 text-center text-lg font-bold text-white"
      >
        링크로 등록하기
      </Link>

      <PushPrompt />

      <MyClaims />

      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-bold">예시</h2>
          <p className="text-sm text-slate-600">예시라서 언론사랑 기사는 다 지어낸 거예요.</p>
        </div>
        <ul className="space-y-3">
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
