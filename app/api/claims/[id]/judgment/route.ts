import { NextResponse } from "next/server";
import { z } from "zod";
import { checkClaimAccess } from "@/lib/claim-access";
import { judgmentInputSchema } from "@/lib/judgment";
import { getJudgmentState, saveJudgment } from "@/lib/judgment-server";
import { STAGES, type Stage } from "@/lib/stage-labels";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentProfileId, TitleError } from "@/lib/titles/server";

type Props = { params: Promise<{ id: string }> };

async function claimStage(id: string): Promise<Stage | null> {
  const { data, error } = await createAdminClient().from("claims").select("stage").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return z.enum(STAGES).parse(data.stage);
}

async function profileOrError(): Promise<string | NextResponse> {
  try {
    return await getCurrentProfileId();
  } catch (error) {
    if (error instanceof TitleError) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    throw error;
  }
}

// 이 소문에 남긴 내 판단과 대조 결과 (나만 봄)
export async function GET(_: Request, { params }: Props) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  const profileId = await profileOrError();
  if (profileId instanceof NextResponse) return profileId;
  const stage = await claimStage(id);
  if (!stage) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json(await getJudgmentState(profileId, id, stage));
}

// 내 판단 남기기. 궁금해요를 누른 사람만, 결과가 나오기 전에만, 한 번만.
export async function POST(request: Request, { params }: Props) {
  const { id } = await params;
  const denied = await checkClaimAccess(id);
  if (denied) return denied;

  const parsed = judgmentInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  const profileId = await profileOrError();
  if (profileId instanceof NextResponse) return profileId;
  const stage = await claimStage(id);
  if (!stage) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const result = await saveJudgment(profileId, id, stage, parsed.data);
  if (result !== "saved") return NextResponse.json({ error: result }, { status: 409 });
  return NextResponse.json({ ok: true });
}
