import { getCurrentProfileId } from "@/lib/titles/server";
import { getRanking } from "@/lib/titles/ranking";
import { respondJson } from "../titles/respond";

// 랭킹 (scope=all 전체, scope=school 우리 학교)
export async function GET(request: Request) {
  const scope = new URL(request.url).searchParams.get("scope") === "school" ? "school" : "all";
  return respondJson(async () => getRanking(await getCurrentProfileId(), scope));
}
