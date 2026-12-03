import "server-only";
import webpush from "web-push";
import { logServerActivity } from "./titles/server";
import { z } from "zod";
import { judgedProfileIds } from "./judgment-server";
import { createAdminClient } from "./supabase/admin";

const GONE_STATUS_CODES = [404, 410];

const subscriptionSchema = z.object({
  id: z.string().uuid(),
  endpoint: z.string().url(),
  keys: z.object({ p256dh: z.string(), auth: z.string() }),
});

function configurePush(): boolean {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) return false;

  webpush.setVapidDetails(subject, publicKey, privateKey);
  return true;
}

// 알림 실패가 추적을 멈추면 안 되므로 오류는 기록만 한다.
// activity를 주면 알림을 받은 사람에게 활동 기록을 남긴다 (칭호 방송부: 판정 결과 알림)
// judgedNote를 주면 이 소문에 내 판단을 남긴 사람에게만 그 문장을 덧붙인다
export async function sendPushToFollowers(
  claimId: string,
  body: string,
  activity?: string,
  judgedNote?: string,
): Promise<void> {
  if (!configurePush()) {
    console.error("푸시 설정이 없어 알림을 보내지 않았습니다");
    return;
  }

  const supabase = createAdminClient();
  const { data: followers, error: followerError } = await supabase
    .from("claim_followers")
    .select("user_id")
    .eq("claim_id", claimId);
  if (followerError) throw followerError;

  const { data, error } = await supabase
    .from("push_subscriptions")
    .select("id, user_id, endpoint, keys")
    .in("user_id", followers.map(({ user_id }) => user_id));
  if (error) throw error;

  const judged = judgedNote
    ? await judgedProfileIds(claimId).catch((judgedError) => {
        console.error("판단 남긴 사람을 못 읽음", judgedError);
        return new Set<string>();
      })
    : new Set<string>();
  const payloadFor = (userId: string) =>
    JSON.stringify({
      title: "팩트알림",
      body: judged.has(userId) ? `${body} ${judgedNote}` : body,
      url: `/app/claims/${claimId}`,
    });

  const received = new Set<string>();
  await Promise.all(
    z.array(subscriptionSchema.extend({ user_id: z.string() })).parse(data).map(async ({ id, user_id, endpoint, keys }) => {
      try {
        await webpush.sendNotification({ endpoint, keys }, payloadFor(user_id));
        received.add(user_id);
      } catch (sendError) {
        if (sendError instanceof webpush.WebPushError && GONE_STATUS_CODES.includes(sendError.statusCode)) {
          await supabase.from("push_subscriptions").delete().eq("id", id);
        } else {
          console.error("푸시 발송 실패", sendError);
        }
      }
    }),
  );

  if (activity && received.size) {
    await logServerActivity([...received], activity, `${claimId}:${Date.now()}`).catch((error) => {
      console.error("알림 기록 실패", error);
    });
  }
}
