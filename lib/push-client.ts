import { z } from "zod";
import { ensureProfile } from "./auth";
import { createClient } from "./supabase/client";

const UNIQUE_VIOLATION = "23505";

const subscriptionSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({ p256dh: z.string(), auth: z.string() }),
});

function decodeBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}

export function isPushSupported(): boolean {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

export async function hasPushSubscription(): Promise<boolean> {
  const registration = await navigator.serviceWorker.ready;
  return (await registration.pushManager.getSubscription()) !== null;
}

// 알림 허용 후 이 기기의 구독 정보를 저장한다. 거절하면 false를 돌려준다.
export async function enablePush(): Promise<boolean> {
  if ((await Notification.requestPermission()) !== "granted") return false;

  const profile = await ensureProfile();
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: decodeBase64Url(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ""),
  });

  const { endpoint, keys } = subscriptionSchema.parse(subscription.toJSON());
  const { error } = await createClient()
    .from("push_subscriptions")
    .insert({ user_id: profile.id, endpoint, keys });
  if (error && error.code !== UNIQUE_VIOLATION) throw error;

  return true;
}
