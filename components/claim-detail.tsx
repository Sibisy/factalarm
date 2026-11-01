"use client";

import { useEffect, useState } from "react";
import {
  getClaim,
  getFollowerCount,
  listClaimArticles,
  listTimeline,
  requestFirstCheck,
  type ClaimArticle,
} from "@/lib/claims";
import { clusterArticles } from "@/lib/clusters";
import { isFollowingClaim } from "@/lib/community";
import type { Correction } from "@/lib/correction";
import { formatDate } from "@/lib/format";
import {
  SAMPLE_CLAIMS,
  type Relation,
  type SampleArticle,
  type TimelineItem,
} from "@/lib/sample-claims";
import { classifyEvidence, hasOpposingReports, type Judgment } from "@/lib/stage";
import type { Stage } from "@/lib/stage-labels";
import { DisputeForm, EvidenceForm, FollowButton } from "./claim-actions";
import { CorrectionCard, type CorrectionSource } from "./correction-card";
import { DemoPanel } from "./demo-panel";
import { StageBadge } from "./stage-badge";

type ArticleView = SampleArticle & {
  url?: string;
  title: string;
  domain: string;
  isSubmitted?: boolean;
};

type View = {
  text: string;
  stage: Stage;
  originalUrl: string | null;
  followers: number;
  articles: ArticleView[];
  timeline: TimelineItem[];
  correction: Correction | null;
  hasOpposing: boolean;
  isSample: boolean;
  isFollowing: boolean;
};

type State = { status: "loading" } | { status: "missing" } | { status: "error" } | { status: "ready"; view: View };

const RELATION_LABELS: Record<Relation, { label: string; color: string }> = {
  refutes: { label: "반박", color: "bg-red-100 text-red-800" },
  supports: { label: "지지", color: "bg-blue-100 text-blue-800" },
  pending: { label: "판단 보류", color: "bg-slate-200 text-slate-800" },
};

function toJudgment({ relation, confidence, is_official_statement, article }: ClaimArticle): Judgment {
  return {
    title: article.title,
    domain: article.domain,
    relation,
    confidence,
    isOfficialStatement: is_official_statement,
    sourceTier: article.source_tier,
  };
}

function getCorrectionSources(articles: ArticleView[]): CorrectionSource[] {
  const sources = articles
    .filter(({ relation }) => relation !== "pending")
    .map(({ press, url }) => [press, { press, url }] as const);
  return [...new Map(sources).values()];
}

async function loadView(id: string): Promise<View | null> {
  const sample = SAMPLE_CLAIMS.find((claim) => claim.id === id);
  if (sample) {
    return {
      ...sample,
      articles: sample.articles.map((article) => ({
        ...article,
        title: article.summary,
        domain: article.press,
      })),
      originalUrl: null,
      hasOpposing: false,
      isSample: true,
      isFollowing: false,
    };
  }

  // 주소가 잘못되었으면 DB가 오류를 내므로 미리 걸러낸다.
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;

  let claim = await getClaim(id);
  if (!claim) return null;

  const isFollowing = await isFollowingClaim(id);

  if (!claim.last_checked_at && isFollowing) {
    await requestFirstCheck(id);
    claim = (await getClaim(id)) ?? claim;
  }

  const [claimArticles, events, followers] = await Promise.all([
    listClaimArticles(id),
    listTimeline(id),
    getFollowerCount(id),
  ]);

  const related = claimArticles
    .map((claimArticle) => ({ claimArticle, judgment: toJudgment(claimArticle) }))
    .map((item) => ({ ...item, evidence: classifyEvidence(item.judgment) }))
    .filter(({ evidence }) => evidence !== "ignored");

  return {
    text: claim.text,
    stage: claim.stage,
    originalUrl: claim.post.raw_url,
    followers,
    correction: claim.correction,
    articles: related.map(({ claimArticle, evidence }) => ({
      title: claimArticle.article.title,
      domain: claimArticle.article.domain,
      press: claimArticle.article.press ?? claimArticle.article.domain,
      date: claimArticle.article.published_at ?? "",
      summary: claimArticle.summary ?? claimArticle.article.title,
      relation: evidence as Relation,
      isCorrection: claimArticle.is_correction_notice,
      isSubmitted: claimArticle.is_submitted,
      url: claimArticle.article.url,
    })),
    timeline:
      events.length > 0
        ? events.map(({ created_at, message }) => ({ date: created_at, message }))
        : [{ date: claim.created_at, message: "게시물을 등록했어요" }],
    hasOpposing: hasOpposingReports(claim.stage, claimArticles.map(toJudgment)),
    isSample: false,
    isFollowing,
  };
}

export function ClaimDetail({ id, demoMode }: { id: string; demoMode: boolean }) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    loadView(id)
      .then((view) => setState(view ? { status: "ready", view } : { status: "missing" }))
      .catch((error) => {
        console.error("상세 불러오기 실패", error);
        setState({ status: "error" });
      });
  }, [id, version]);

  if (state.status === "loading") return <Notice>기사를 확인하는 중이에요…</Notice>;
  if (state.status === "missing") return <Notice>게시물을 찾을 수 없어요.</Notice>;
  if (state.status === "error") {
    return <Notice>불러오지 못했어요. 잠시 후 다시 열어 주세요.</Notice>;
  }

  const { view } = state;
  const clusters = clusterArticles(view.articles);
  const reload = () => setVersion((current) => current + 1);

  return (
    <div className="space-y-6">
      {view.isSample && <Notice>화면 모양을 보여주는 예시예요. 언론사와 기사는 모두 가상이에요.</Notice>}

      <section className="space-y-3">
        <StageBadge stage={view.stage} />
        {view.hasOpposing && <p className="text-sm text-slate-600">다른 보도도 있어요</p>}
        <h1 className="text-xl font-bold">{view.text}</h1>
        <p className="text-sm text-slate-600">{view.followers}명이 궁금해함</p>
        {view.originalUrl && (
          <a
            href={view.originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block font-semibold text-blue-600 underline"
          >
            원본 게시물 보기
          </a>
        )}
      </section>

      {!view.isSample && !view.isFollowing && <FollowButton claimId={id} onFollowed={reload} />}

      {demoMode && view.isFollowing && <DemoPanel claimId={id} onChecked={reload} />}

      {view.correction && (
        <CorrectionCard
          correction={view.correction}
          sources={getCorrectionSources(view.articles)}
        />
      )}

      <section>
        <h2 className="text-lg font-bold">기사</h2>
        {view.articles.length === 0 ? (
          <p className="mt-2 text-slate-600">아직 찾은 기사가 없어요. 찾으면 여기에 보여 드릴게요.</p>
        ) : (
          <>
            <p className="mt-1 text-sm text-slate-600">
              기사 {view.articles.length}건 · 독립 출처 {clusters.length}곳
            </p>
            <ul className="mt-3 space-y-3">
              {clusters.map(([first, ...others]) => (
                <ArticleGroup key={`${first.press}-${first.date}`} first={first} others={others} />
              ))}
            </ul>
          </>
        )}
      </section>

      <section>
        <h2 className="text-lg font-bold">타임라인</h2>
        <ol className="mt-3 space-y-3 border-l-2 border-slate-200 pl-4">
          {view.timeline.map(({ date, message }, index) => (
            <li key={`${index}-${date}`}>
              <p className="text-sm text-slate-500">{formatDate(date)}</p>
              <p>{message}</p>
            </li>
          ))}
        </ol>
      </section>

      {view.isFollowing && (
        <section className="space-y-3">
          <EvidenceForm claimId={id} onAdded={reload} />
          <DisputeForm claimId={id} />
        </section>
      )}
    </div>
  );
}

function ArticleGroup({ first, others }: { first: ArticleView; others: ArticleView[] }) {
  return (
    <li className="rounded-2xl border border-slate-200 px-4 py-3">
      <ArticleItem article={first} />
      {others.length > 0 && (
        <details className="mt-3 border-t border-slate-200 pt-3">
          <summary className="text-sm font-semibold text-slate-600">
            비슷한 기사 {others.length}건 더 보기
          </summary>
          <div className="mt-3 space-y-4">
            {others.map((article) => (
              <ArticleItem key={`${article.press}-${article.date}`} article={article} />
            ))}
          </div>
        </details>
      )}
    </li>
  );
}

function ArticleItem({ article }: { article: ArticleView }) {
  const relation = RELATION_LABELS[article.relation];

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-2 py-0.5 text-sm font-semibold ${relation.color}`}>
          {relation.label}
        </span>
        {article.isCorrection && (
          <span className="rounded-full bg-purple-100 px-2 py-0.5 text-sm font-semibold text-purple-800">
            정정보도
          </span>
        )}
        {article.isSubmitted && (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-sm font-semibold text-slate-700">
            학생 제출
          </span>
        )}
      </div>
      <p className="mt-2">{article.summary}</p>
      <p className="mt-1 text-sm text-slate-500">
        {article.press} · {article.date ? formatDate(article.date) : "날짜 미상"}
      </p>
      {article.url && (
        <a
          href={article.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 inline-block text-sm font-semibold text-blue-600 underline"
        >
          원문 보기
        </a>
      )}
    </div>
  );
}

function Notice({ children }: { children: string }) {
  return <p className="rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-700">{children}</p>;
}
