import { checkTitles, getCurrentProfileId } from "@/lib/titles/server";
import { respondJson } from "../respond";

// 칭호 조건을 다시 계산하고, 새로 딴 칭호를 돌려준다 (화면이 알림을 띄운다)
export async function POST() {
  return respondJson(async () => ({ titles: await checkTitles(await getCurrentProfileId()) }));
}
