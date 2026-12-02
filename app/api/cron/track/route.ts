import { NextResponse } from "next/server";
import { settleFinishedSeason } from "@/lib/league/server";
import { checkDueClaims } from "@/lib/pipeline";

const MAX_CLAIMS_PER_RUN = 20;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  // 학교 대항전: 끝난 시즌이 있으면 확정하고 우승 칭호를 준다. 실패해도 추적은 계속한다.
  const league = await settleFinishedSeason().catch((error) => {
    console.error("학교 대항전 확정 실패", error);
    return null;
  });

  try {
    return NextResponse.json({ ...(await checkDueClaims(MAX_CLAIMS_PER_RUN)), league });
  } catch (error) {
    console.error("예약 추적 실패", error);
    return NextResponse.json({ error: "track_failed" }, { status: 500 });
  }
}
