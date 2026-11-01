import { NextResponse } from "next/server";
import { checkClaimAccess } from "@/lib/claim-access";
import { runFirstCheck } from "@/lib/pipeline";

// 등록 직후 1차 검색. 이후 추적은 Cron이 맡으므로, AI 비용이 반복되지 않게 처음 1번만 실행한다.
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const denied = await checkClaimAccess(id);
  if (denied) return denied;

  try {
    await runFirstCheck(id);
    return NextResponse.json({ status: "checked" });
  } catch (error) {
    console.error("1차 검색 실패", error);
    return NextResponse.json({ error: "check_failed" }, { status: 500 });
  }
}
