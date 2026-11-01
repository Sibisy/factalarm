import { NextResponse } from "next/server";
import { checkDueClaims } from "@/lib/pipeline";

const MAX_CLAIMS_PER_RUN = 20;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    return NextResponse.json(await checkDueClaims(MAX_CLAIMS_PER_RUN));
  } catch (error) {
    console.error("예약 추적 실패", error);
    return NextResponse.json({ error: "track_failed" }, { status: 500 });
  }
}
