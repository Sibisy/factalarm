import "server-only";
import { z } from "zod";
import { breakdownSchema } from "./breakdown";
import { now } from "./clock";
import { clusterArticles } from "./clusters";
import { correctionSchema } from "./correction";
import { countEvidenceSources, getTrackingDay, type EvidenceCounts } from "./evidence-view";
import { getSampleLastDate, SAMPLE_CLAIMS } from "./sample-claims";
import { getCardClaimText, getCardSummary, type CardSummary } from "./share-card";
import { classifyEvidence } from "./stage";
import { STAGES, type Stage } from "./stage-labels";
import { createAdminClient } from "./supabase/admin";

export type CardData = {
  text: string;
  stage: Stage;
  summary: CardSummary;
  counts: EvidenceCounts;
  trackingDay: number;
  isSample: boolean;
};

const claimSchema = z.object({
  text: z.string(),
  stage: z.enum(STAGES),
  created_at: z.string(),
  demo_time_offset_hours: z.number(),
  correction: correctionSchema.nullable(),
  breakdown: breakdownSchema.nullable(),
  hidden: z.boolean(),
});

const articleSchema = z.object({
  relation: z.enum(["refutes", "supports", "unrelated", "mentions_only"]),
  confidence: z.number(),
  is_official_statement: z.boolean(),
  article: z.object({
    title: z.string(),
    domain: z.string(),
    source_tier: z.enum(["OFFICIAL", "FACTCHECK", "PRESS"]),
  }),
});

// 카드는 링크만 있으면 누구나(카톡 미리보기 등) 보므로, 화면에 이미 보이는 내용만 담는다.
export async function loadCardData(
  id: string,
  { includeHidden = false }: { includeHidden?: boolean } = {},
): Promise<CardData | null> {
  const sample = SAMPLE_CLAIMS.find((claim) => claim.id === id);
  if (sample) {
    const articles = sample.articles.map((article) => ({
      ...article,
      title: article.summary,
      domain: article.press,
    }));
    return {
      text: getCardClaimText(sample.text),
      stage: sample.stage,
      summary: getCardSummary({ correction: sample.correction, breakdown: null }),
      counts: countEvidenceSources(clusterArticles(articles)),
      trackingDay: getTrackingDay(new Date(sample.createdAt), getSampleLastDate(sample)),
      isSample: true,
    };
  }

  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("claims")
    .select("text, stage, created_at, demo_time_offset_hours, correction, breakdown, hidden")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const claim = claimSchema.parse(data);
  // 관리자가 숨긴 소문은 카드도 만들지 않는다 (관리자 화면에서 볼 때만 만든다).
  if (claim.hidden && !includeHidden) return null;

  const { data: rows, error: articleError } = await supabase
    .from("claim_articles")
    .select("relation, confidence, is_official_statement, article:articles(title, domain, source_tier)")
    .eq("claim_id", id);
  if (articleError) throw articleError;

  const related = z
    .array(articleSchema)
    .parse(rows)
    .map(({ relation, confidence, is_official_statement, article }) => ({
      title: article.title,
      domain: article.domain,
      relation: classifyEvidence({
        title: article.title,
        domain: article.domain,
        relation,
        confidence,
        isOfficialStatement: is_official_statement,
        sourceTier: article.source_tier,
      }),
    }))
    .filter(
      (article): article is typeof article & { relation: "refutes" | "supports" | "pending" } =>
        article.relation !== "ignored",
    );

  return {
    text: getCardClaimText(claim.text),
    stage: claim.stage,
    summary: getCardSummary(claim),
    counts: countEvidenceSources(clusterArticles(related)),
    trackingDay: getTrackingDay(new Date(claim.created_at), now(claim.demo_time_offset_hours)),
    isSample: false,
  };
}
