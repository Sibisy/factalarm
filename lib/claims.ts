import { logActivity, requestTitleCheck } from "./titles/client";
import { z } from "zod";
import { ensureProfile } from "./auth";
import { breakdownSchema } from "./breakdown";
import { CATEGORIES } from "./categories";
import { correctionSchema } from "./correction";
import { STAGES } from "./stage-labels";
import { createClient } from "./supabase/client";
import { isInstagramUrl, normalizeUrl } from "./url";
import { assertCanWrite } from "./write-guard";

const CLAIM_COLUMNS =
  "id, text, category, stage, created_at, last_checked_at, demo_time_offset_hours, correction, breakdown, post:posts(raw_url)";
const UNIQUE_VIOLATION = "23505";

const claimSchema = z.object({
  id: z.string().uuid(),
  text: z.string(),
  category: z.string(),
  stage: z.enum(STAGES),
  created_at: z.string(),
  last_checked_at: z.string().nullable(),
  demo_time_offset_hours: z.number(),
  correction: correctionSchema.nullable(),
  breakdown: breakdownSchema.nullable(),
  post: z.object({ raw_url: z.string() }),
});

export type Claim = z.infer<typeof claimSchema>;

const claimArticleSchema = z.object({
  relation: z.enum(["refutes", "supports", "unrelated", "mentions_only"]),
  confidence: z.number(),
  summary: z.string().nullable(),
  is_correction_notice: z.boolean(),
  is_official_statement: z.boolean(),
  is_submitted: z.boolean(),
  article: z.object({
    url: z.string(),
    title: z.string(),
    press: z.string().nullable(),
    domain: z.string(),
    published_at: z.string().nullable(),
    source_tier: z.enum(["OFFICIAL", "FACTCHECK", "PRESS"]),
  }),
});

export type ClaimArticle = z.infer<typeof claimArticleSchema>;

const timelineEventSchema = z.object({ message: z.string(), created_at: z.string() });

export type TimelineEvent = z.infer<typeof timelineEventSchema>;

export const newClaimSchema = z.object({
  url: z.string().url("링크를 확인해 주세요."),
  text: z
    .string()
    .trim()
    .min(1, "궁금한 내용을 적어 주세요.")
    .max(300, "300자 안으로 적어 주세요.")
    .refine((text) => !text.includes("○"), "○○ 부분을 채워 주세요."),
  category: z.enum(CATEGORIES.map(({ value }) => value) as [string, ...string[]]),
});

export type NewClaim = z.infer<typeof newClaimSchema>;

export async function listMyClaims(): Promise<Claim[]> {
  await ensureProfile();

  const { data, error } = await createClient()
    .from("claim_followers")
    .select(`created_at, claim:claims(${CLAIM_COLUMNS})`)
    .order("created_at", { ascending: false });
  if (error) throw error;

  return z.array(z.object({ claim: claimSchema })).parse(data).map(({ claim }) => claim);
}

export async function getClaim(id: string): Promise<Claim | null> {
  await ensureProfile();

  const { data, error } = await createClient()
    .from("claims")
    .select(CLAIM_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;

  return data ? claimSchema.parse(data) : null;
}

export async function listClaimArticles(claimId: string): Promise<ClaimArticle[]> {
  const { data, error } = await createClient()
    .from("claim_articles")
    .select(
      "relation, confidence, summary, is_correction_notice, is_official_statement, is_submitted, article:articles(url, title, press, domain, published_at, source_tier)",
    )
    .eq("claim_id", claimId);
  if (error) throw error;

  return z.array(claimArticleSchema).parse(data);
}

export async function listTimeline(claimId: string): Promise<TimelineEvent[]> {
  const { data, error } = await createClient()
    .from("timeline_events")
    .select("message, created_at")
    .eq("claim_id", claimId)
    .order("created_at");
  if (error) throw error;

  return z.array(timelineEventSchema).parse(data);
}

const pendingChecks = new Map<string, Promise<void>>();

// 실패해도 화면은 보여주고, 다음에 열 때 다시 시도한다.
export function requestFirstCheck(claimId: string): Promise<void> {
  const pending = pendingChecks.get(claimId);
  if (pending) return pending;

  const check = fetch(`/api/claims/${claimId}/check`, { method: "POST" })
    .then((response) => {
      if (!response.ok) console.error("1차 검색 실패", response.status);
    })
    .finally(() => pendingChecks.delete(claimId));
  pendingChecks.set(claimId, check);
  return check;
}

export async function getFollowerCount(claimId: string): Promise<number> {
  const { data, error } = await createClient().rpc("claim_follower_count", {
    target_claim_id: claimId,
  });
  if (error) throw error;

  return z.number().parse(data);
}

export type ExistingPost = {
  followers: number;
  claims: { id: string; text: string; followers: number }[];
};

// 같은 게시물이 이미 등록돼 있으면 그 주장들을 돌려준다.
export async function findExistingPost(url: string): Promise<ExistingPost | null> {
  await ensureProfile();
  const supabase = createClient();

  const { data, error } = await supabase
    .from("posts")
    .select("id, claims(id, text)")
    .eq("normalized_url", normalizeUrl(url))
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  const post = z
    .object({
      id: z.string().uuid(),
      claims: z.array(z.object({ id: z.string().uuid(), text: z.string() })),
    })
    .parse(data);
  if (post.claims.length === 0) return null;

  const { data: followers, error: countError } = await supabase.rpc("post_follower_count", {
    target_post_id: post.id,
  });
  if (countError) throw countError;

  return {
    followers: z.number().parse(followers),
    claims: await Promise.all(
      post.claims.map(async (claim) => ({
        ...claim,
        followers: await getFollowerCount(claim.id),
      })),
    ),
  };
}

export async function followClaim(claimId: string): Promise<void> {
  const profile = await ensureProfile();

  const { error } = await createClient()
    .from("claim_followers")
    .insert({ claim_id: claimId, user_id: profile.id });
  // 이미 팔로우한 주장이면 그대로 둔다.
  if (error && error.code !== UNIQUE_VIOLATION) throw error;
  requestTitleCheck();
}

// 궁금해요 취소
export async function unfollowClaim(claimId: string): Promise<void> {
  const profile = await ensureProfile();
  const { error } = await createClient()
    .from("claim_followers")
    .delete()
    .eq("claim_id", claimId)
    .eq("user_id", profile.id);
  if (error) throw error;
  logActivity("unfollow", claimId);
}

async function findOrCreatePost(rawUrl: string): Promise<string> {
  const supabase = createClient();
  const normalizedUrl = normalizeUrl(rawUrl);

  const findPost = () =>
    supabase.from("posts").select("id").eq("normalized_url", normalizedUrl).maybeSingle();

  const { data: existing, error: findError } = await findPost();
  if (findError) throw findError;
  if (existing) return existing.id;

  const { data: created, error: createError } = await supabase
    .from("posts")
    .insert({
      normalized_url: normalizedUrl,
      raw_url: rawUrl,
      platform: isInstagramUrl(rawUrl) ? "instagram" : "other",
    })
    .select("id")
    .single();
  if (!createError) return created.id;
  if (createError.code !== UNIQUE_VIOLATION) throw createError;

  // 그사이 다른 학생이 같은 게시물을 먼저 등록한 경우
  const { data: raced, error: retryError } = await findPost();
  if (retryError || !raced) throw retryError ?? createError;
  return raced.id;
}

export async function registerClaim({ url, text, category }: NewClaim): Promise<string> {
  const profile = await ensureProfile();
  await assertCanWrite("claims");
  const supabase = createClient();
  const postId = await findOrCreatePost(url);

  const { data: claim, error: claimError } = await supabase
    .from("claims")
    .insert({ post_id: postId, text, category, created_by: profile.id })
    .select("id")
    .single();
  if (claimError) throw claimError;

  const { error: followError } = await supabase
    .from("claim_followers")
    .insert({ claim_id: claim.id, user_id: profile.id });
  if (followError) throw followError;

  requestTitleCheck(1500);
  return claim.id;
}
