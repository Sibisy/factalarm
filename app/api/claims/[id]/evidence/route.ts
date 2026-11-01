import { NextResponse } from "next/server";
import { z } from "zod";
import { fetchSubmittedArticle } from "@/lib/article-fetch";
import { checkClaimAccess } from "@/lib/claim-access";
import { now } from "@/lib/clock";
import { checkClaim } from "@/lib/pipeline";
import { createUserClient } from "@/lib/supabase/server";

const DAILY_LIMIT = 5;
const DAY_MS = 24 * 60 * 60 * 1000;

const bodySchema = z.object({ url: z.string().url().max(2000) });

// 학생이 낸 기사는 판단 보류로만 보여주고 단계에는 반영하지 않는다. 제출자 이름은 화면에 보이지 않는다.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const denied = await checkClaimAccess(id);
  if (denied) return denied;

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "invalid_url" }, { status: 400 });

  const supabase = await createUserClient();
  const { data: profileId, error: profileError } = await supabase.rpc("current_profile_id");
  if (profileError) return NextResponse.json({ error: "failed" }, { status: 500 });

  const since = new Date(now().getTime() - DAY_MS).toISOString();
  const { count, error: countError } = await supabase
    .from("evidence_submissions")
    .select("id", { count: "exact", head: true })
    .gte("created_at", since);
  if (countError) return NextResponse.json({ error: "failed" }, { status: 500 });
  if ((count ?? 0) >= DAILY_LIMIT) {
    return NextResponse.json({ error: "too_many" }, { status: 429 });
  }

  const { error: insertError } = await supabase
    .from("evidence_submissions")
    .insert({ claim_id: id, user_id: profileId, url: body.data.url });
  if (insertError) return NextResponse.json({ error: "failed" }, { status: 500 });

  const article = await fetchSubmittedArticle(body.data.url);
  if (!article) return NextResponse.json({ error: "unreadable" }, { status: 422 });

  try {
    await checkClaim(id, { submittedArticle: article });
    return NextResponse.json({ status: "checked" });
  } catch (error) {
    console.error("근거 추가 실패", error);
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}
