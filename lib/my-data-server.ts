import "server-only";
import { createAdminClient } from "./supabase/admin";
import { TITLE_BY_ID } from "./titles/catalog";

// 내 정보: 내 데이터 내려받기, 탈퇴

// 내가 가진 기록을 한 파일로 모은다. 다른 사람 정보(누가 궁금해했는지 등)는 넣지 않는다.
export async function exportMyData(profileId: string) {
  const admin = createAdminClient();
  const [profile, account, claims, follows, disputes, titles, events, judgments] = await Promise.all([
    admin.from("profiles").select("nickname, school_code, created_at, profile_public, title_main").eq("id", profileId).single(),
    admin.from("profile_accounts").select("username, created_at").eq("profile_id", profileId).maybeSingle(),
    admin.from("claims").select("id, text, category, stage, created_at, post:posts(raw_url)").eq("created_by", profileId),
    admin.from("claim_followers").select("created_at, claim:claims(id, text)").eq("user_id", profileId),
    admin.from("disputes").select("reason, evidence_url, status, created_at, claim:claims(id, text)").eq("user_id", profileId),
    admin.from("user_titles").select("title_id, earned_at").eq("profile_id", profileId),
    admin.from("activity_events").select("kind, created_at").eq("profile_id", profileId),
    admin.from("claim_judgments").select("verdict, signals, created_at, claim:claims(id, text)").eq("profile_id", profileId),
  ]);
  for (const res of [profile, account, claims, follows, disputes, titles, events, judgments]) if (res.error) throw res.error;

  const p = profile.data as { nickname: string | null; school_code: string | null; created_at: string; profile_public: boolean; title_main: string | null };
  const eventCounts: Record<string, number> = {};
  for (const e of (events.data ?? []) as { kind: string }[]) eventCounts[e.kind] = (eventCounts[e.kind] ?? 0) + 1;

  return {
    exportedAt: new Date().toISOString(),
    about: "팩트알림이 나에 대해 저장한 기록입니다. 이름, 전화번호, 이메일은 받지 않아서 없습니다.",
    account: account.data ? { username: (account.data as { username: string }).username, joinedAt: (account.data as { created_at: string }).created_at } : null,
    profile: {
      nickname: p.nickname,
      schoolCode: p.school_code,
      createdAt: p.created_at,
      profilePublic: p.profile_public,
      mainTitle: p.title_main ? (TITLE_BY_ID.get(p.title_main)?.name ?? p.title_main) : null,
    },
    claims: claims.data ?? [],
    follows: follows.data ?? [],
    disputes: disputes.data ?? [],
    // 내 판단 먼저 남기기 (verdict: true 사실 같아, false 가짜 같아, unsure 모르겠어)
    judgments: judgments.data ?? [],
    titles: ((titles.data ?? []) as { title_id: string; earned_at: string }[]).map((t) => ({
      title: TITLE_BY_ID.get(t.title_id)?.name ?? t.title_id,
      earnedAt: t.earned_at,
    })),
    activityCounts: eventCounts,
  };
}

// 탈퇴: 계정, 프로필, 칭호, 활동 기록, 알림 구독을 지운다.
// 내가 올린 소문은 지우지 않고 "올린 사람 없음"으로 남긴다 (다른 친구들이 궁금해요를 눌러 둔 소문이라서).
export async function deleteMyAccount(profileId: string): Promise<void> {
  const admin = createAdminClient();
  const [account, devices] = await Promise.all([
    admin.from("profile_accounts").select("credential_user_id").eq("profile_id", profileId).maybeSingle(),
    admin.from("profile_devices").select("auth_user_id").eq("profile_id", profileId),
  ]);
  if (account.error) throw account.error;
  if (devices.error) throw devices.error;

  // 프로필을 지우면 연결된 기록이 같이 지워지고, 소문의 올린 사람은 비워진다 (DB 규칙)
  const { error } = await admin.from("profiles").delete().eq("id", profileId);
  if (error) throw error;

  const authIds = [
    ...((devices.data ?? []) as { auth_user_id: string }[]).map((d) => d.auth_user_id),
    ...(account.data ? [(account.data as { credential_user_id: string }).credential_user_id] : []),
  ];
  for (const id of new Set(authIds)) {
    const { error: authError } = await admin.auth.admin.deleteUser(id);
    if (authError) console.error("로그인 정보 지우기 실패", authError);
  }
}
