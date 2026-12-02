import { requestTitleCheck } from "./titles/client";
import { z } from "zod";
import { ensureProfile } from "./auth";
import { decodeBase64Url, isSameServerKey } from "./push-key";
import { createClient } from "./supabase/client";

const UNIQUE_VIOLATION = "23505";

const subscriptionSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({ p256dh: z.string(), auth: z.string() }),
});

const serverKey = () => decodeBase64Url(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "");

export function isPushSupported(): boolean {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

// 서버 키가 바뀌기 전에 만든 구독은 지우고 "구독 안 함"으로 본다. 그래야 다시 켜라는 안내가 뜬다.
export async function hasPushSubscription(): Promise<boolean> {
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();
  if (!subscription) return false;
  if (isSameServerKey(subscription.options.applicationServerKey, serverKey())) return true;

  await subscription.unsubscribe();
  return false;
}

// 알림 허용 후 이 기기의 구독 정보를 저장한다. 거절하면 false를 돌려준다.
export async function enablePush(): Promise<boolean> {
  if ((await Notification.requestPermission()) !== "granted") return false;

  const profile = await ensureProfile();
  const registration = await navigator.serviceWorker.ready;
  const old = await registration.pushManager.getSubscription();
  if (old && !isSameServerKey(old.options.applicationServerKey, serverKey())) await old.unsubscribe();

  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: serverKey(),
  });

  const { endpoint, keys } = subscriptionSchema.parse(subscription.toJSON());
  const { error } = await createClient()
    .from("push_subscriptions")
    .insert({ user_id: profile.id, endpoint, keys });
  if (error && error.code !== UNIQUE_VIOLATION) throw error;

  requestTitleCheck();
  return true;
}
