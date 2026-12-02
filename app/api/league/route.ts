import { getLeague } from "@/lib/league/server";
import { getCurrentProfileId } from "@/lib/titles/server";
import { respondJson } from "../titles/respond";

// 학교 대항전: 이번 시즌 순위, 내 학교, 지난 시즌 우승 학교
export async function GET() {
  return respondJson(async () => getLeague(await getCurrentProfileId()));
}
