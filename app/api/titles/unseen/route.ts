import { getCurrentProfileId, getEquipped, takeUnseenTitles } from "@/lib/titles/server";
import { respondJson } from "../respond";

// 아직 알림을 안 띄운 칭호 (관리자가 준 칭호 등)와 지금 대표 칭호. 조건 계산 없이 가볍게 확인한다.
export async function POST() {
  return respondJson(async () => {
    const profileId = await getCurrentProfileId();
    const [titles, equipped] = await Promise.all([takeUnseenTitles(profileId), getEquipped(profileId)]);
    // 관리자가 대표 칭호를 빼앗았을 수도 있어서 지금 대표 칭호도 같이 보낸다
    return { titles, equipped };
  });
}
