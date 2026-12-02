import "server-only";
import { createClient } from "@supabase/supabase-js";
import { toCredentialEmail } from "./account-rules";
import { createAdminClient } from "./supabase/admin";
import { supabaseAnonKey, supabaseUrl } from "./supabase/env";
import { createUserClient } from "./supabase/server";
import { moveTitleRecords } from "./titles/server";

export class AccountError extends Error {
  constructor(
    readonly code:
      | "unauthorized"
      | "username_taken"
      | "already_has_account"
      | "wrong_credentials"
      | "not_logged_in",
  ) {
    super(code);
  }
}

type Device = { authUserId: string; profileId: string; username: string | null };

// 요청을 보낸 폰(익명 계정)과 그 폰이 연결된 프로필, 로그인한 아이디를 찾는다.
async function getDevice(): Promise<Device> {
  const { data: auth } = await (await createUserClient()).auth.getUser();
  if (!auth.user) throw new AccountError("unauthorized");

  const admin = createAdminClient();
  const { data: device, error } = await admin
    .from("profile_devices")
    .select("profile_id")
    .eq("auth_user_id", auth.user.id)
    .single();
  if (error) throw error;

  const { data: account, error: accountError } = await admin
    .from("profile_accounts")
    .select("username")
    .eq("profile_id", device.profile_id)
    .maybeSingle();
  if (accountError) throw accountError;

  return { authUserId: auth.user.id, profileId: device.profile_id, username: account?.username ?? null };
}

export async function isUsernameTaken(username: string): Promise<boolean> {
  const { data, error } = await createAdminClient()
    .from("profile_accounts")
    .select("username")
    .eq("username", username)
    .maybeSingle();
  if (error) throw error;
  return data !== null;
}

// 가입: 지금 폰의 프로필(지금까지 기록 포함)에 아이디·비밀번호를 붙인다.
export async function signUp(username: string, password: string): Promise<void> {
  const device = await getDevice();
  if (device.username) throw new AccountError("already_has_account");
  if (await isUsernameTaken(username)) throw new AccountError("username_taken");

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email: toCredentialEmail(username),
    password,
    email_confirm: true,
  });
  if (error) {
    if (error.code === "email_exists") throw new AccountError("username_taken");
    throw error;
  }

  const { error: attachError } = await admin.rpc("attach_account", {
    p_credential_user_id: data.user.id,
    p_profile_id: device.profileId,
    p_username: username,
  });
  if (attachError) {
    // 연결에 실패하면 만든 확인용 계정을 지워서 아이디가 묶이지 않게 한다.
    await admin.auth.admin.deleteUser(data.user.id);
    throw attachError;
  }
}

// 로그인: 비밀번호를 확인하고, 이 폰을 계정 프로필에 연결한다. 이 폰에 있던 기록은 합친다.
export async function logIn(username: string, password: string): Promise<void> {
  const device = await getDevice();
  if (device.username) throw new AccountError("already_has_account");

  // 쿠키를 쓰지 않는 따로 된 연결로 비밀번호만 확인하고 바로 버린다.
  const checker = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await checker.auth.signInWithPassword({
    email: toCredentialEmail(username),
    password,
  });
  if (error || !data.user) throw new AccountError("wrong_credentials");
  await checker.auth.signOut();

  const admin = createAdminClient();
  const { data: account, error: accountError } = await admin
    .from("profile_accounts")
    .select("profile_id")
    .eq("credential_user_id", data.user.id)
    .single();
  if (accountError) throw accountError;

  // 칭호·활동 기록은 합치기 전에 옮긴다 (합치면 이 기기 프로필이 지워진다)
  await moveTitleRecords(device.profileId, account.profile_id);

  const { error: mergeError } = await admin.rpc("merge_into_account", {
    p_from_profile_id: device.profileId,
    p_to_profile_id: account.profile_id,
  });
  if (mergeError) throw mergeError;
}

export async function logOut(pushEndpoint: string | null): Promise<void> {
  const device = await getDevice();
  if (!device.username) throw new AccountError("not_logged_in");

  const { error } = await createAdminClient().rpc("detach_device", {
    p_auth_user_id: device.authUserId,
    p_push_endpoint: pushEndpoint,
  });
  if (error) throw error;
}

// 앱 잠금 PIN을 잊었을 때: 이 폰에 로그인한 계정의 비밀번호가 맞는지만 확인한다 (기록은 안 바꾼다)
export async function verifyOwnPassword(password: string): Promise<void> {
  const device = await getDevice();
  if (!device.username) throw new AccountError("not_logged_in");
  const checker = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await checker.auth.signInWithPassword({
    email: toCredentialEmail(device.username),
    password,
  });
  if (error || !data.user) throw new AccountError("wrong_credentials");
  await checker.auth.signOut();
}
