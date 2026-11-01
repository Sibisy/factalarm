import Link from "next/link";
import { ClaimCard } from "@/components/claim-card";
import { MyClaims } from "@/components/my-claims";
import { PushPrompt } from "@/components/push-prompt";
import { SAMPLE_CLAIMS } from "@/lib/sample-claims";

export default function HomePage() {
  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-2xl font-bold">내 기록</h1>
        <p className="mt-1 text-slate-600">내가 체크한 게시물이 여기에 모여요.</p>
      </section>

      <Link
        href="/new"
        className="block rounded-xl bg-blue-600 py-4 text-center text-lg font-bold text-white"
      >
        링크로 등록하기
      </Link>

      <PushPrompt />

      <MyClaims />

      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-bold">예시</h2>
          <p className="text-sm text-slate-600">언론사와 기사는 모두 가상이에요.</p>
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
