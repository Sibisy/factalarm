import { getCurrentProfileId, takeUnseenTitles } from "@/lib/titles/server";
import { respondJson } from "../respond";

// 아직 알림을 안 띄운 칭호 (관리자가 준 칭호 등). 조건 계산 없이 가볍게 확인한다.
export async function POST() {
  return respondJson(async () => ({ titles: await takeUnseenTitles(await getCurrentProfileId()) }));
}
