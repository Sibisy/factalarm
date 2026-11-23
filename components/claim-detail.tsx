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
import { now } from "@/lib/clock";
import { clusterArticles } from "@/lib/clusters";
import { isFollowingClaim } from "@/lib/community";
import type { Correction } from "@/lib/correction";
import {
  countEvidenceSources,
  getEvidenceShares,
  getPressAliases,
  getTrackingDay,
  type EvidenceCounts,
} from "@/lib/evidence-view";
import { formatDate } from "@/lib/format";
import { toPlainText } from "@/lib/plain-text";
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
  createdAt: string;
  lastCheckedAt: string | null;
  demoOffsetHours: number;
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
      lastCheckedAt: null,
      demoOffsetHours: 0,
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
      summary: toPlainText(claimArticle.summary ?? claimArticle.article.title),
      relation: evidence as Relation,
      isCorrection: claimArticle.is_correction_notice,
      isSubmitted: claimArticle.is_submitted,
      url: claimArticle.article.url,
    })),
    timeline:
      events.length > 0
        ? events.map(({ created_at, message }) => ({
            date: created_at,
            // 예전에 저장된 "단계가 바뀌었어요: 🔴 …" 형식을 새 문구로 보여준다.
            message: message.replace(/^단계가 바뀌었어요: \S+\s/u, "단계가 바뀌었어요. 지금은 "),
          }))
        : [{ date: claim.created_at, message: "게시물을 등록했어요" }],
    hasOpposing: hasOpposingReports(claim.stage, claimArticles.map(toJudgment)),
    isSample: false,
    isFollowing,
    createdAt: claim.created_at,
    lastCheckedAt: claim.last_checked_at,
    demoOffsetHours: claim.demo_time_offset_hours,
  };
}

export function ClaimDetail({ id, demoMode }: { id: string; demoMode: boolean }) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [version, setVersion] = useState(0);
  const [hidePress, setHidePress] = useState(false);

  useEffect(() => {
    loadView(id)
      .then((view) => setState(view ? { status: "ready", view } : { status: "missing" }))
      .catch((error) => {
        console.error("상세 불러오기 실패", error);
        setState({ status: "error" });
      });
  }, [id, version]);

  if (state.status === "loading") return <Notice>기사 찾는 중</Notice>;
  if (state.status === "missing") return <Notice>게시물을 찾을 수 없어요.</Notice>;
  if (state.status === "error") {
    return <Notice>불러오지 못했어요. 조금 있다가 다시 열어 주세요.</Notice>;
  }

  const { view } = state;
  const clusters = clusterArticles(view.articles);
  const reload = () => setVersion((current) => current + 1);
  const aliases = getPressAliases(view.articles.map(({ press }) => press));
  const pressName = (press: string) => (hidePress ? (aliases.get(press) ?? "언론사") : press);
  const trackingDay = getTrackingDay(
    new Date(view.createdAt),
    now(view.demoOffsetHours, demoMode),
  );

  return (
    <div className="space-y-6">
      {view.isSample && <Notice>보여주기용 예시예요. 언론사랑 기사는 다 지어낸 거예요.</Notice>}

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

      <TrackingSummary
        day={trackingDay}
        articleCount={view.articles.length}
        lastCheckedAt={view.lastCheckedAt}
      />

      {!view.isSample && !view.isFollowing && <FollowButton claimId={id} onFollowed={reload} />}

      {demoMode && view.isFollowing && <DemoPanel claimId={id} onChecked={reload} />}

      {view.correction && (
        <CorrectionCard
          correction={view.correction}
          sources={getCorrectionSources(view.articles).map((source) => ({
            ...source,
            press: pressName(source.press),
          }))}
        />
      )}

      <section>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-black">기사</h2>
          {view.articles.length > 0 && (
            <button
              type="button"
              aria-pressed={hidePress}
              onClick={() => setHidePress((current) => !current)}
              className={`border-2 border-slate-900 px-3 py-1.5 text-sm font-bold ${
                hidePress ? "bg-slate-900 text-white" : "bg-transparent text-slate-900"
              }`}
            >
              {hidePress ? "언론사 보이기" : "언론사 가리기"}
            </button>
          )}
        </div>
        {view.articles.length === 0 ? (
          <p className="mt-2 text-slate-600">아직 찾은 기사가 없어요. 찾으면 여기 올라와요.</p>
        ) : (
          <>
            {hidePress && (
              <p className="mt-2 text-sm text-slate-600">
                언론사 이름을 가렸어요. 누가 썼는지 말고 내용만 보고 판단해 봐요.
              </p>
            )}
            <EvidenceBar counts={countEvidenceSources(clusters)} />
            <p className="mt-2 text-sm text-slate-600">
              기사 {view.articles.length}건 · 독립 출처 {clusters.length}곳
            </p>
            <ul className="mt-3 space-y-3">
              {clusters.map(([first, ...others]) => (
                <ArticleGroup
                  key={`${first.press}-${first.date}`}
                  first={first}
                  others={others}
                  pressName={pressName}
                />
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

function TrackingSummary({
  day,
  articleCount,
  lastCheckedAt,
}: {
  day: number;
  articleCount: number;
  lastCheckedAt: string | null;
}) {
  return (
    <section className="rounded-2xl bg-blue-50 px-4 py-4">
      <p className="text-lg font-bold text-blue-900">{day}일째 따라가는 중</p>
      <p className="mt-1 text-sm text-blue-900">
        지금까지 기사 {articleCount}건을 찾았어요
        {lastCheckedAt ? ` · 마지막 확인 ${formatDate(lastCheckedAt)}` : ""}
      </p>
      <p className="mt-2 text-sm text-blue-800">
        등록만 해 두면 며칠마다 알아서 다시 찾아봐요.
      </p>
    </section>
  );
}

const EVIDENCE_BAR: { key: keyof EvidenceCounts; label: string; color: string }[] = [
  { key: "refutes", label: "반박", color: "bg-red-500" },
  { key: "supports", label: "지지", color: "bg-blue-500" },
  { key: "pending", label: "판단 보류", color: "bg-slate-400" },
];

function EvidenceBar({ counts }: { counts: EvidenceCounts }) {
  const shares = getEvidenceShares(counts);
  const summary = EVIDENCE_BAR.map(({ key, label }) => `${label} ${counts[key]}곳`).join(" · ");

  return (
    <div className="mt-3">
      <div role="img" aria-label={summary} className="flex h-4 overflow-hidden border border-slate-900 bg-slate-100">
        {EVIDENCE_BAR.map(({ key, color }) =>
          shares[key] > 0 ? <div key={key} className={color} style={{ width: `${shares[key]}%` }} /> : null,
        )}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold text-slate-700">
        {EVIDENCE_BAR.map(({ key, label, color }) => (
          <li key={key} className="flex items-center gap-1">
            <span className={`inline-block h-3 w-3 rounded-full ${color}`} aria-hidden />
            {label} {counts[key]}곳
          </li>
        ))}
      </ul>
    </div>
  );
}

function ArticleGroup({
  first,
  others,
  pressName,
}: {
  first: ArticleView;
  others: ArticleView[];
  pressName: (press: string) => string;
}) {
  return (
    <li className="rounded-2xl border border-slate-200 px-4 py-3">
      <ArticleItem article={first} pressName={pressName} />
      {others.length > 0 && (
        <details className="mt-3 border-t border-slate-200 pt-3">
          <summary className="text-sm font-semibold text-slate-600">
            비슷한 기사 {others.length}건 더 보기
          </summary>
          <div className="mt-3 space-y-4">
            {others.map((article) => (
              <ArticleItem
                key={`${article.press}-${article.date}`}
                article={article}
                pressName={pressName}
              />
            ))}
          </div>
        </details>
      )}
    </li>
  );
}

function ArticleItem({
  article,
  pressName,
}: {
  article: ArticleView;
  pressName: (press: string) => string;
}) {
  const relation = RELATION_LABELS[article.relation];
  const showTitle = article.title !== article.summary;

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
      <p className="mt-2 text-xs font-semibold text-slate-500">AI 요약</p>
      <p className="text-base font-bold leading-snug">{article.summary}</p>
      {showTitle && (
        <p className="mt-1 text-sm text-slate-500">
          <span className="font-semibold">원래 제목</span> {article.title}
        </p>
      )}
      <p className="mt-1 text-sm text-slate-500">
        {pressName(article.press)} · {article.date ? formatDate(article.date) : "날짜 미상"}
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
