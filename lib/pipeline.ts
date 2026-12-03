import "server-only";
import { z } from "zod";
import { getSourceTier } from "@/config/sources";
import { extractKeywords, judgeArticle, splitClaim, writeCorrection, type ArticleJudgment } from "./ai";
import { buildBreakdown } from "./breakdown";
import { now } from "./clock";
import { correctionSchema, type Correction } from "./correction";
import { getNewsProvider } from "./news";
import { NaverNewsProvider } from "./news/naver";
import type { NewsArticle, SearchContext } from "./news/types";
import { hasResult } from "./judgment";
import { getCheckNotification, JUDGED_NOTE, WEEK_NOTICE_MESSAGE } from "./notifications";
import { sendPushToFollowers } from "./push";
import { getAgeInDays, getNextCheckAt, planDueChecks, shouldSendWeekNotice } from "./schedule";
import {
  classifyEvidence,
  computeStage,
  holdSubmittedJudgment,
  needsCorrectionCard,
  type Judgment,
} from "./stage";
import { getStageText, STAGES, type Stage } from "./stage-labels";
import { createAdminClient } from "./supabase/admin";

const QUERY_SUFFIXES = ["정정보도", "반박", "사실무근", "오보", "팩트체크", "공식 확인"];
const MAX_ARTICLES_PER_RUN = 20;
const JUDGE_BATCH_SIZE = 4;

// AI가 응답하지 못하면 기사를 버리지 않고 판단 보류로 남긴다.
const HELD_JUDGMENT: ArticleJudgment = {
  relation: "mentions_only",
  confidence: 0,
  summary_one_line: "요약을 못 만들었어요. 원문에서 확인하세요.",
  is_correction_notice: false,
  is_official_statement: false,
};

const claimRowSchema = z.object({
  id: z.string().uuid(),
  text: z.string(),
  stage: z.enum(STAGES),
  created_at: z.string(),
  demo_time_offset_hours: z.number(),
  search_keywords: z.array(z.string()).nullable(),
  week_notice_sent: z.boolean(),
  correction: correctionSchema.nullable(),
});

const judgedRowSchema = z.object({
  relation: z.enum(["refutes", "supports", "unrelated", "mentions_only"]),
  confidence: z.number(),
  summary: z.string().nullable(),
  is_official_statement: z.boolean(),
  is_submitted: z.boolean(),
  article: z.object({
    url: z.string(),
    title: z.string(),
    press: z.string().nullable(),
    domain: z.string(),
    source_tier: z.enum(["OFFICIAL", "FACTCHECK", "PRESS"]),
  }),
});

function toJudgment(row: z.infer<typeof judgedRowSchema>): Judgment {
  return {
    title: row.article.title,
    domain: row.article.domain,
    relation: row.relation,
    confidence: row.confidence,
    isOfficialStatement: row.is_official_statement,
    sourceTier: row.article.source_tier,
  };
}

async function searchArticles(keywords: string[], context: SearchContext): Promise<NewsArticle[]> {
  const base = keywords.join(" ");
  const queries = [base, ...QUERY_SUFFIXES.map((suffix) => `${base} ${suffix}`)];
  const provider = getNewsProvider();

  const results = await Promise.all(queries.map((query) => provider.search(query, context)));
  return [...new Map(results.flat().map((article) => [article.url, article])).values()];
}

async function judgeAll(claim: string, articles: NewsArticle[]): Promise<ArticleJudgment[]> {
  const judgments: ArticleJudgment[] = [];

  for (let i = 0; i < articles.length; i += JUDGE_BATCH_SIZE) {
    const batch = articles.slice(i, i + JUDGE_BATCH_SIZE);
    judgments.push(
      ...(await Promise.all(
        batch.map((article) =>
          judgeArticle(claim, article).catch((error) => {
            console.error("기사 판정 실패", error);
            return HELD_JUDGMENT;
          }),
        ),
      )),
    );
  }
  return judgments;
}

// 새 소식이 있을 때만 다시 쓴다. AI가 실패하면 카드가 없어도 추적은 계속한다.
async function updateCorrection({
  text,
  current,
  stage,
  hasNews,
  judged,
}: {
  text: string;
  current: Correction | null;
  stage: Stage;
  hasNews: boolean;
  judged: z.infer<typeof judgedRowSchema>[];
}): Promise<Correction | null> {
  if (!needsCorrectionCard(stage)) return null;
  if (current && !hasNews) return current;

  const reports = judged
    .filter((row) => ["refutes", "supports"].includes(classifyEvidence(toJudgment(row))))
    .map(({ summary, article }) => ({ press: article.press ?? article.domain, text: summary ?? article.title }));

  try {
    return await writeCorrection(text, reports);
  } catch (error) {
    console.error("바로잡기 카드 작성 실패", error);
    return current;
  }
}

// 요청이 동시에 와도 1차 검색은 한 번만 돈다. 실패하면 다음에 다시 시도할 수 있게 되돌린다.
export async function runFirstCheck(claimId: string): Promise<void> {
  const supabase = createAdminClient();

  const { data: started, error } = await supabase
    .from("claims")
    .update({ last_checked_at: now().toISOString() })
    .eq("id", claimId)
    .is("last_checked_at", null)
    .select("id");
  if (error) throw error;
  if (started.length === 0) return;

  try {
    // 검색어를 먼저 정해 두면 1차 검색과 바로 확인이 같은 검색어를 쓴다.
    const keywords = await ensureKeywords(claimId);
    const instant = runInstantCheck(claimId, keywords).catch((instantError) => {
      console.error("바로 확인 실패", instantError);
    });
    await checkClaim(claimId, { isFirstCheck: true });
    await instant;
  } catch (checkError) {
    await supabase.from("claims").update({ last_checked_at: null }).eq("id", claimId);
    throw checkError;
  }
}

async function ensureKeywords(claimId: string): Promise<string[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("claims")
    .select("text, search_keywords")
    .eq("id", claimId)
    .single();
  if (error) throw error;

  const row = z
    .object({ text: z.string(), search_keywords: z.array(z.string()).nullable() })
    .parse(data);
  if (row.search_keywords) return row.search_keywords;

  const keywords = await extractKeywords(row.text);
  const { error: updateError } = await supabase
    .from("claims")
    .update({ search_keywords: keywords })
    .eq("id", claimId);
  if (updateError) throw updateError;
  return keywords;
}

const INSTANT_SUFFIXES = ["", " 사실", " 팩트체크"];
const MAX_INSTANT_ARTICLES = 12;

// 등록 직후 "바로 확인": 네이버 키가 있으면 시연 모드여도 진짜 네이버 뉴스에서 이미 나온 기사를 정확도순으로 찾는다.
// 결과는 claims.breakdown에 기사 제목·언론사·링크만 담는다 (본문은 저장하지 않는다).
export async function runInstantCheck(claimId: string, keywords: string[]): Promise<void> {
  const supabase = createAdminClient();
  const { data, error } = await supabase.from("claims").select("text").eq("id", claimId).single();
  if (error) throw error;
  const { text } = z.object({ text: z.string() }).parse(data);

  // 네이버 키가 아직 없으면 지금 쓰는 검색(시연 모드면 가상 기사)으로 대신한다.
  const provider = process.env.NAVER_CLIENT_ID
    ? new NaverNewsProvider("sim")
    : getNewsProvider();
  const context = { claimCreatedAt: now(), now: now() };
  const base = keywords.join(" ");
  const results = await Promise.all(
    INSTANT_SUFFIXES.map((suffix) => provider.search(`${base}${suffix}`, context)),
  );
  const articles = [...new Map(results.flat().map((article) => [article.url, article])).values()].slice(
    0,
    MAX_INSTANT_ARTICLES,
  );

  const draft = await splitClaim(text, articles);
  const breakdown = buildBreakdown(draft, articles);

  const { error: updateError } = await supabase
    .from("claims")
    .update({ breakdown })
    .eq("id", claimId);
  if (updateError) throw updateError;
}

// 주장 하나를 검색 → 판정 → 단계 계산 → 타임라인 기록까지 처리한다.
export async function checkClaim(
  claimId: string,
  {
    isFirstCheck = false,
    submittedArticle,
  }: { isFirstCheck?: boolean; submittedArticle?: NewsArticle } = {},
): Promise<void> {
  const supabase = createAdminClient();

  const { data: claimRow, error: claimError } = await supabase
    .from("claims")
    .select(
      "id, text, stage, created_at, demo_time_offset_hours, search_keywords, week_notice_sent, correction",
    )
    .eq("id", claimId)
    .single();
  if (claimError) throw claimError;

  const claim = claimRowSchema.parse(claimRow);
  const checkedAt = now(claim.demo_time_offset_hours);
  const keywords = claim.search_keywords ?? (await extractKeywords(claim.text));

  const searched = await searchArticles(keywords, {
    claimCreatedAt: new Date(claim.created_at),
    now: checkedAt,
  });
  const found = submittedArticle ? [submittedArticle, ...searched] : searched;

  const loadJudged = async () => {
    const { data, error } = await supabase
      .from("claim_articles")
      .select(
        "relation, confidence, summary, is_official_statement, is_submitted, article:articles(url, title, press, domain, source_tier)",
      )
      .eq("claim_id", claimId);
    if (error) throw error;
    return z.array(judgedRowSchema).parse(data);
  };

  const judgedUrls = new Set((await loadJudged()).map(({ article }) => article.url));
  const newArticles = found
    .filter(({ url }) => !judgedUrls.has(url))
    .slice(0, MAX_ARTICLES_PER_RUN);
  const isSubmitted = ({ url }: NewsArticle) => url === submittedArticle?.url;
  const judgments = (await judgeAll(claim.text, newArticles)).map((judgment, index) =>
    isSubmitted(newArticles[index]) ? holdSubmittedJudgment(judgment) : judgment,
  );

  for (const [index, article] of newArticles.entries()) {
    const judgment = judgments[index];
    const { data: saved, error: articleError } = await supabase
      .from("articles")
      .upsert(
        {
          url: article.url,
          title: article.title,
          description: article.description,
          press: article.press,
          domain: article.domain,
          published_at: article.publishedAt,
          source_tier: getSourceTier(
            article.domain,
            article.title,
            judgment.is_official_statement,
          ),
        },
        { onConflict: "url" },
      )
      .select("id")
      .single();
    if (articleError) throw articleError;

    const { error: linkError } = await supabase.from("claim_articles").upsert(
      {
        claim_id: claimId,
        article_id: saved.id,
        relation: judgment.relation,
        confidence: judgment.confidence,
        summary: judgment.summary_one_line,
        is_correction_notice: judgment.is_correction_notice,
        is_official_statement: judgment.is_official_statement,
        is_submitted: isSubmitted(article),
        judged_at: checkedAt.toISOString(),
      },
      { onConflict: "claim_id,article_id", ignoreDuplicates: true },
    );
    if (linkError) throw linkError;
  }

  const judged = (await loadJudged()).filter(({ is_submitted }) => !is_submitted);
  const stage = computeStage(judged.map(toJudgment));
  const correction = await updateCorrection({
    text: claim.text,
    current: claim.correction,
    stage,
    hasNews: newArticles.length > 0 || stage !== claim.stage,
    judged,
  });
  const eventTime = checkedAt.toISOString();
  const events: Record<string, string>[] = [];

  if (isFirstCheck) {
    events.push({
      claim_id: claimId,
      type: "registered",
      message: "게시물을 등록했어요",
      created_at: claim.created_at,
    });
  }
  const relatedCount = judgments.filter(({ relation }) => relation !== "unrelated").length;
  if (relatedCount > 0) {
    events.push({
      claim_id: claimId,
      type: "articles_found",
      message: `새 기사 ${relatedCount}건을 찾았어요`,
      created_at: eventTime,
    });
  }
  const hasCorrection = judgments.some(({ is_correction_notice }) => is_correction_notice);
  if (hasCorrection) {
    events.push({
      claim_id: claimId,
      type: "correction_found",
      message: "정정보도가 나왔어요",
      created_at: eventTime,
    });
  }
  if (stage !== claim.stage) {
    events.push({
      claim_id: claimId,
      type: "stage_changed",
      from_stage: claim.stage,
      to_stage: stage,
      message: `단계가 바뀌었어요. 지금은 ${getStageText(stage)}`,
      created_at: eventTime,
    });
  }

  const createdAt = new Date(claim.created_at);
  const sendWeekNotice = shouldSendWeekNotice(
    stage,
    getAgeInDays(createdAt, checkedAt),
    claim.week_notice_sent,
  );
  if (sendWeekNotice) {
    events.push({
      claim_id: claimId,
      type: "week_notice",
      message: WEEK_NOTICE_MESSAGE,
      created_at: eventTime,
    });
  }

  for (const event of events) {
    const { error } = await supabase.from("timeline_events").insert(event);
    if (error) throw error;
  }

  const { error: updateError } = await supabase
    .from("claims")
    .update({
      stage,
      last_checked_at: eventTime,
      next_check_at: getNextCheckAt(createdAt, checkedAt).toISOString(),
      search_keywords: keywords,
      week_notice_sent: claim.week_notice_sent || sendWeekNotice,
      correction,
    })
    .eq("id", claimId);
  if (updateError) throw updateError;

  // 등록 직후 결과는 화면에서 바로 보여주므로 푸시를 보내지 않는다.
  if (isFirstCheck) return;

  const messages = [
    getCheckNotification(claim.stage, stage, hasCorrection),
    sendWeekNotice ? WEEK_NOTICE_MESSAGE : null,
  ].filter((message) => message !== null);

  for (const message of messages) {
    const activity = message === WEEK_NOTICE_MESSAGE ? undefined : "result_push";
    const judgedNote = activity && hasResult(stage) ? JUDGED_NOTE : undefined;
    await sendPushToFollowers(claimId, message, activity, judgedNote).catch((error) => {
      console.error("푸시 알림 실패", error);
    });
  }
}

// 확인할 때가 된 주장을 처리한다. 하나가 실패해도 나머지는 계속한다.
// 첫 확인이 실패했던 주장도 여기서 다시 첫 확인을 시도한다.
export async function checkDueClaims(limit: number): Promise<{ checked: number; failed: number }> {
  const { data, error } = await createAdminClient()
    .from("claims")
    .select("id, last_checked_at")
    .lte("next_check_at", now().toISOString())
    .order("next_check_at")
    .limit(limit);
  if (error) throw error;

  let failed = 0;
  for (const { id, kind } of planDueChecks(data)) {
    const run = kind === "first" ? runFirstCheck(id) : checkClaim(id);
    await run.catch((checkError) => {
      console.error("주장 추적 실패", id, checkError);
      failed += 1;
    });
  }
  return { checked: data.length - failed, failed };
}

// 시연 패널: 이 주장의 시간만 앞으로 돌리고 바로 다시 확인한다.
export async function advanceDemoClaim(claimId: string, hours: number): Promise<void> {
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("claims")
    .select("demo_time_offset_hours")
    .eq("id", claimId)
    .single();
  if (error) throw error;

  const { error: updateError } = await supabase
    .from("claims")
    .update({ demo_time_offset_hours: data.demo_time_offset_hours + hours })
    .eq("id", claimId);
  if (updateError) throw updateError;

  await checkClaim(claimId);
}
