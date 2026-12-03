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
import type { Breakdown } from "@/lib/breakdown";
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
  getSampleLastDate,
  SAMPLE_CLAIMS,
  type Relation,
  type SampleArticle,
  type TimelineItem,
} from "@/lib/sample-claims";
import { classifyEvidence, hasOpposingReports, type Judgment } from "@/lib/stage";
import type { Stage } from "@/lib/stage-labels";
import { DisputeForm, EvidenceForm, FollowButton, UnfollowButton } from "./claim-actions";
import { SecretLine } from "./titles/secret-line";
import { PrivateText } from "./privacy/private-text";
import { logActivity } from "@/lib/titles/client";
import { CorrectionCard, type CorrectionSource } from "./correction-card";
import { DemoPanel } from "./demo-panel";
import { InstantCheck } from "./instant-check";
import { JudgmentSection } from "./judgment";
import { ShareCard } from "./share-card";
import { SpotButton, SpotGame } from "./spot-game";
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
  breakdown: Breakdown | null;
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
        title: article.title ?? article.summary,
        domain: article.press,
      })),
      originalUrl: null,
      breakdown: null,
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
    breakdown: claim.breakdown,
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
  // 친구가 보낸 틀린 그림 찾기 링크(?spot=1)로 들어오면 바로 연다
  const [spotOpen, setSpotOpen] = useState(
    () => typeof window !== "undefined" && new URLSearchParams(window.location.search).has("spot"),
  );

  useEffect(() => {
    loadView(id)
      .then((view) => setState(view ? { status: "ready", view } : { status: "missing" }))
      .catch((error) => {
        console.error("상세 불러오기 실패", error);
        setState({ status: "error" });
      });
  }, [id, version]);

  // 소문을 연 시각을 서버가 확인한다 (새벽이면 숨은 칭호 올빼미)
  useEffect(() => {
    logActivity("claim_view", id);
  }, [id]);

  if (state.status === "loading") return <Notice>소문을 나누고 이미 나온 기사를 찾는 중이에요</Notice>;
  if (state.status === "missing") return <Notice>게시물을 찾을 수 없어요.</Notice>;
  if (state.status === "error") {
    return <Notice>불러오지 못했어요. 조금 있다가 다시 열어 주세요.</Notice>;
  }

  const { view } = state;
  const clusters = clusterArticles(view.articles);
  const reload = () => setVersion((current) => current + 1);
  const aliases = getPressAliases([
    ...view.articles.map(({ press }) => press),
    ...(view.breakdown?.parts.flatMap(({ sources }) => sources.map(({ press }) => press)) ?? []),
    ...(view.correction?.spot?.rows.flatMap(({ sources }) => sources) ?? []),
  ]);
  const pressName = (press: string) => (hidePress ? (aliases.get(press) ?? "언론사") : press);
  const trackingDay = getTrackingDay(
    new Date(view.createdAt),
    view.isSample ? getSampleLastDate(view) : now(view.demoOffsetHours, demoMode),
  );

  return (
    <div className="space-y-7">
      {view.isSample && <Notice>시연용으로 지어낸 소문과 가상 기사로 만든 예시예요. 기사 링크는 실제 페이지가 없어요.</Notice>}

      <section className="space-y-2">
        <StageBadge stage={view.stage} />
        {view.hasOpposing && <p className="text-[13px] text-slate-500">다른 보도도 있어요</p>}
        <h1 className="text-[22px] leading-snug font-bold">
          <PrivateText>{view.text}</PrivateText>
        </h1>
        {!view.isSample && <p className="text-[14px] text-slate-500">{view.followers}명이 궁금해함</p>}
        {view.originalUrl && (
          <a
            href={view.originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block text-[14px] font-semibold text-blue-600"
          >
            원본 게시물 보기
          </a>
        )}
      </section>

      {view.breakdown && <InstantCheck breakdown={view.breakdown} pressName={pressName} />}

      <TrackingSummary
        day={trackingDay}
        articleCount={view.articles.length}
        lastCheckedAt={view.lastCheckedAt}
      />

      {!view.isSample && !view.isFollowing && <FollowButton claimId={id} stage={view.stage} onFollowed={reload} />}

      {!view.isSample && view.isFollowing && <JudgmentSection claimId={id} stage={view.stage} version={version} />}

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

      {view.correction?.spot && <SpotButton onOpen={() => setSpotOpen(true)} />}
      {spotOpen && view.correction?.spot && (
        <SpotGame
          claimId={id}
          stage={view.stage}
          spot={view.correction.spot}
          pressName={pressName}
          onClose={() => setSpotOpen(false)}
        />
      )}

      <section>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold">기사</h2>
          {view.articles.length > 0 && (
            <button
              type="button"
              aria-pressed={hidePress}
              onClick={() => setHidePress((current) => !current)}
              className={`rounded-lg px-3 py-1.5 text-[13px] font-semibold ${
                hidePress ? "bg-slate-800 text-white" : "bg-slate-100 text-slate-700"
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
                언론사 이름을 가렸어요.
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

      <ShareCard claimId={id} version={version} />

      <section>
        <h2 className="text-xl font-bold">타임라인</h2>
        <ol className="mt-3 space-y-4 border-l-2 border-slate-100 pl-4">
          {view.timeline.map(({ date, message }, index) => (
            <li key={`${index}-${date}`}>
              <p className="text-[13px] text-slate-500">{formatDate(date)}</p>
              <p>{message}</p>
            </li>
          ))}
        </ol>
      </section>

      {view.isFollowing && (
        <section className="space-y-3">
          <EvidenceForm claimId={id} onAdded={reload} />
          <DisputeForm claimId={id} />
          {!view.isSample && <UnfollowButton claimId={id} onUnfollowed={reload} />}
        </section>
      )}

      <SecretLine id="wildfire" text="마침내 들불처럼 번졌다" />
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
    <section className="rounded-2xl bg-slate-100 px-5 py-4">
      <p className="text-[17px] font-bold">{day}일째 따라가는 중</p>
      <p className="mt-1 text-[14px] text-slate-700">
        지금까지 기사 {articleCount}건을 찾았어요
        {lastCheckedAt ? ` · 마지막 확인 ${formatDate(lastCheckedAt)}` : ""}
      </p>
      <p className="mt-1 text-[13px] text-slate-500">
        며칠마다 자동으로 다시 검색해요.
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
      <div role="img" aria-label={summary} className="flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-slate-100">
        {EVIDENCE_BAR.map(({ key, color }) =>
          shares[key] > 0 ? <div key={key} className={color} style={{ width: `${shares[key]}%` }} /> : null,
        )}
      </div>
      <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px] font-medium text-slate-600">
        {EVIDENCE_BAR.map(({ key, label, color }) => (
          <li key={key} className="flex items-center gap-1">
            <span className={`inline-block h-2 w-2 rounded-full ${color}`} aria-hidden />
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
    <li className="rounded-2xl bg-slate-50 px-4 py-4">
      <ArticleItem article={first} pressName={pressName} />
      {others.length > 0 && (
        <details className="mt-3 border-t border-slate-200 pt-3">
          <summary className="text-[13px] font-semibold text-slate-500">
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
        <span className={`rounded-md px-1.5 py-0.5 text-[12px] font-semibold ${relation.color}`}>
          {relation.label}
        </span>
        {article.isCorrection && (
          <span className="rounded-md bg-purple-50 px-1.5 py-0.5 text-[12px] font-semibold text-purple-700">
            정정보도
          </span>
        )}
        {article.isSubmitted && (
          <span className="rounded-md bg-slate-200 px-1.5 py-0.5 text-[12px] font-semibold text-slate-700">
            학생 제출
          </span>
        )}
      </div>
      <p className="mt-2 text-[16px] leading-snug font-semibold">{article.summary}</p>
      {showTitle && (
        <p className="mt-1 text-sm text-slate-500">
          원래 제목 · {article.title}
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
          className="mt-2 inline-block text-[13px] font-semibold text-blue-600"
        >
          원문 보기
        </a>
      )}
    </div>
  );
}

function Notice({ children }: { children: string }) {
  return <p className="rounded-xl bg-slate-100 px-4 py-3 text-[14px] text-slate-600">{children}</p>;
}
