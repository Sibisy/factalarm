import { z } from "zod";
import { clearProfileCache, ensureProfile } from "./auth";
import { isPushSupported } from "./push-client";
import { createClient } from "./supabase/client";

export const ACCOUNT_CHANGED = "factalarm:account-changed";

export type AccountResult =
  | "ok"
  | "username_taken"
  | "wrong_credentials"
  | "already_has_account"
  | "signup_paused"
  | "failed";

// 지금 이 폰이 로그인한 아이디. 로그인하지 않았으면 null.
export async function getUsername(): Promise<string | null> {
  await ensureProfile();
  const { data, error } = await createClient().from("profile_accounts").select("username").maybeSingle();
  if (error) throw error;
  return data ? z.string().parse(data.username) : null;
}

// 머리글에 보여줄 이름: 닉네임이 있으면 닉네임, 없으면 아이디
export type AccountLabel = { username: string; nickname: string | null; name: string };

export async function getAccountLabel(): Promise<AccountLabel | null> {
  const [username, profile] = await Promise.all([getUsername(), ensureProfile()]);
  if (!username) return null;
  return { username, nickname: profile.nickname, name: profile.nickname || username };
}

export async function isAdmin(): Promise<boolean> {
  const response = await fetch("/api/admin/me", { cache: "no-store" });
  if (!response.ok) return false;
  const parsed = z.object({ admin: z.boolean() }).safeParse(await response.json());
  return parsed.success && parsed.data.admin;
}

export type AccountInfo = { username: string; nickname: string | null; joinedAt: string; followCount: number; createdCount: number };

// 프로필 화면: 아이디, 가입일, 내가 궁금해한 소문 수, 내가 등록한 소문 수
export async function getAccountInfo(): Promise<AccountInfo | null> {
  const profile = await ensureProfile();
  const supabase = createClient();
  const { data, error } = await supabase.from("profile_accounts").select("username, created_at").maybeSingle();
  if (error) throw error;
  if (!data) return null;

  const [follows, created] = await Promise.all([
    supabase.from("claim_followers").select("*", { count: "exact", head: true }),
    supabase.from("claims").select("*", { count: "exact", head: true }).eq("created_by", profile.id),
  ]);
  if (follows.error) throw follows.error;
  if (created.error) throw created.error;

  const account = z.object({ username: z.string(), created_at: z.string() }).parse(data);
  return {
    username: account.username,
    nickname: profile.nickname,
    joinedAt: account.created_at,
    followCount: follows.count ?? 0,
    createdCount: created.count ?? 0,
  };
}

async function post(path: string, body: unknown): Promise<AccountResult> {
  // 아직 익명 계정이 없으면 먼저 만든다. 서버는 이 폰을 익명 계정으로 알아본다.
  await ensureProfile();
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (response.ok) {
    clearProfileCache();
    window.dispatchEvent(new Event(ACCOUNT_CHANGED));
    return "ok";
  }

  const { error } = z
    .object({ error: z.string() })
    .catch({ error: "failed" })
    .parse(await response.json().catch(() => null));
  if (error === "username_taken" || error === "wrong_credentials" || error === "already_has_account" || error === "signup_paused") {
    return error;
  }
  return "failed";
}

export function signUp(username: string, password: string): Promise<AccountResult> {
  return post("/api/account/signup", { username, password });
}

export function logIn(username: string, password: string): Promise<AccountResult> {
  return post("/api/account/login", { username, password });
}

async function getPushEndpoint(): Promise<string | null> {
  if (!isPushSupported()) return null;
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  return subscription?.endpoint ?? null;
}

export async function logOut(): Promise<AccountResult> {
  return post("/api/account/logout", { pushEndpoint: await getPushEndpoint().catch(() => null) });
}

export type UsernameStatus = "available" | "taken" | "unknown";

export async function checkUsername(name: string): Promise<UsernameStatus> {
  const response = await fetch("/api/account/username", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  if (!response.ok) return "unknown";
  const parsed = z.object({ available: z.boolean() }).safeParse(await response.json());
  if (!parsed.success) return "unknown";
  return parsed.data.available ? "available" : "taken";
}
