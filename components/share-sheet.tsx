"use client";

import { PrivateText } from "./privacy/private-text";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { findExistingPost, followClaim, type ExistingPost } from "@/lib/claims";
import { NewClaimForm } from "./new-claim-form";

type State =
  | { status: "loading" }
  | { status: "new" }
  | { status: "existing"; post: ExistingPost }
  | { status: "error" };

export function ShareSheet({ sharedUrl }: { sharedUrl: string | null }) {
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40">
      <section className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white px-4 pt-5 pb-8">
        <div className="mb-5 flex items-center justify-between">
          <h1 className="text-xl font-bold">게시물 등록</h1>
          <Link href="/" className="px-2 py-1 font-semibold text-slate-500">
            닫기
          </Link>
        </div>
        {sharedUrl ? (
          <SharedPost url={sharedUrl} />
        ) : (
          <>
            <p className="mb-4 rounded-xl bg-amber-100 px-4 py-3 text-sm text-amber-900">
              공유한 내용에 링크가 없어요. 링크를 직접 붙여 넣어 주세요.
            </p>
            <NewClaimForm />
          </>
        )}
      </section>
    </div>
  );
}

function SharedPost({ url }: { url: string }) {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    findExistingPost(url)
      .then((post) => setState(post ? { status: "existing", post } : { status: "new" }))
      .catch((error) => {
        console.error("게시물 확인 실패", error);
        setState({ status: "error" });
      });
  }, [url]);

  if (state.status === "loading") return <p className="text-slate-600">확인하는 중</p>;
  if (state.status === "error") {
    return <p className="text-slate-600">확인이 안 됐어요. 조금 있다가 다시 공유해 주세요.</p>;
  }
  if (state.status === "new") return <NewClaimForm sharedUrl={url} />;

  return <ExistingClaims post={state.post} onAddNew={() => setState({ status: "new" })} />;
}

function ExistingClaims({ post, onAddNew }: { post: ExistingPost; onAddNew: () => void }) {
  const router = useRouter();
  const [followingId, setFollowingId] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  async function follow(claimId: string) {
    setFollowingId(claimId);
    setFailed(false);
    try {
      await followClaim(claimId);
      router.push(`/claims/${claimId}`);
    } catch (error) {
      console.error("팔로우 실패", error);
      setFailed(true);
      setFollowingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <p className="font-semibold">이미 {post.followers}명이 궁금해한 게시물이에요</p>

      <ul className="space-y-3">
        {post.claims.map((claim) => (
          <li key={claim.id} className="rounded-2xl border border-slate-200 px-4 py-4">
            <p className="font-semibold">
              <PrivateText>{claim.text}</PrivateText>
            </p>
            <p className="mt-1 text-sm text-slate-600">{claim.followers}명이 궁금해함</p>
            <button
              type="button"
              disabled={followingId !== null}
              onClick={() => follow(claim.id)}
              className="mt-3 w-full rounded-xl bg-blue-600 py-3 font-bold text-white disabled:opacity-50"
            >
              나도 궁금해요
            </button>
          </li>
        ))}
      </ul>

      {failed && (
        <p role="alert" className="rounded-xl bg-amber-100 px-4 py-3 text-sm text-amber-900">
          잘 안 됐어요. 조금 있다가 다시 해 주세요.
        </p>
      )}

      <button
        type="button"
        onClick={onAddNew}
        className="w-full rounded-xl bg-slate-100 py-3 font-semibold text-slate-700"
      >
        다른 내용 등록
      </button>
    </div>
  );
}
