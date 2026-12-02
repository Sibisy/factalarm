import { getCodex, getCurrentProfileId } from "@/lib/titles/server";
import { respondJson } from "./respond";

// 칭호 도감: 모든 칭호 (숨은 칭호는 가려서), 내가 딴 칭호, 대표 칭호
export async function GET() {
  return respondJson(async () => getCodex(await getCurrentProfileId()));
}
