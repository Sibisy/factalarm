import { NextResponse } from "next/server";
import { z } from "zod";
import { correctionSchema } from "@/lib/correction";
import { SAMPLE_CLAIMS } from "@/lib/sample-claims";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentProfileId, logServerActivity, TitleError } from "@/lib/titles/server";

type Props = { params: Promise<{ id: string }> };

async function hasSpot(id: string): Promise<boolean> {
  if (SAMPLE_CLAIMS.some((sample) => sample.id === id)) return true;
  if (!z.string().uuid().safeParse(id).success) return false;
  const { data, error } = await createAdminClient().from("claims").select("correction").eq("id", id).maybeSingle();
  if (error) throw error;
  const correction = correctionSchema.nullable().safeParse(data?.correction ?? null);
  return correction.success && !!correction.data?.spot;
}

// 틀린 그림 찾기를 정답 보기 없이 다 찾았을 때 기록한다 (돋보기 칭호). 같은 소문은 한 번만 센다.
export async function POST(_: Request, { params }: Props) {
  const { id } = await params;
  if (!(await hasSpot(id))) return NextResponse.json({ error: "not_found" }, { status: 404 });
  try {
    await logServerActivity([await getCurrentProfileId()], "spot_clear", id);
  } catch (error) {
    if (error instanceof TitleError) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    throw error;
  }
  return NextResponse.json({ ok: true });
}
