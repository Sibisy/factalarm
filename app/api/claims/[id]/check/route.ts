import { NextResponse } from "next/server";
import { z } from "zod";
import { runFirstCheck } from "@/lib/pipeline";
import { createUserClient } from "@/lib/supabase/server";

// 등록 직후 1차 검색. 이후 추적은 Cron이 맡으므로, AI 비용이 반복되지 않게 처음 1번만 실행한다.
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const parsedId = z.string().uuid().safeParse((await params).id);
  if (!parsedId.success) return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  const claimId = parsedId.data;

  const supabase = await createUserClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { data: follow } = await supabase
    .from("claim_followers")
    .select("claim_id")
    .eq("claim_id", claimId)
    .maybeSingle();
  if (!follow) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  try {
    await runFirstCheck(claimId);
    return NextResponse.json({ status: "checked" });
  } catch (error) {
    console.error("1차 검색 실패", error);
    return NextResponse.json({ error: "check_failed" }, { status: 500 });
  }
}
