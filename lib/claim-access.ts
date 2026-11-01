import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createUserClient } from "./supabase/server";

// AI 비용이 드는 요청은 그 주장을 팔로우한 로그인 사용자만 부를 수 있다. 문제가 있으면 오류 응답을 돌려준다.
export async function checkClaimAccess(id: string): Promise<NextResponse | null> {
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  }

  const supabase = await createUserClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { data: follow } = await supabase
    .from("claim_followers")
    .select("claim_id")
    .eq("claim_id", id)
    .maybeSingle();
  return follow ? null : NextResponse.json({ error: "forbidden" }, { status: 403 });
}
