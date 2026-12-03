import { deleteMyJudgments } from "@/lib/judgment-server";
import { getCurrentProfileId } from "@/lib/titles/server";
import { respondJson } from "../../titles/respond";

// 내 판단 기록 모두 지우기
export async function DELETE() {
  return respondJson(async () => ({ deleted: await deleteMyJudgments(await getCurrentProfileId()) }));
}
