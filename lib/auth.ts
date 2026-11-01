import { z } from "zod";
import { createClient } from "./supabase/client";

const profileSchema = z.object({
  id: z.string().uuid(),
  nickname: z.string().nullable(),
  school_code: z.string().nullable(),
  role: z.enum(["student", "moderator"]),
});

export type Profile = z.infer<typeof profileSchema>;

let pending: Promise<Profile> | null = null;

async function loadProfile(): Promise<Profile> {
  const supabase = createClient();

  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;

  if (!sessionData.session) {
    const { error } = await supabase.auth.signInAnonymously();
    if (error) throw error;
  }

  // 프로필은 익명 계정이 만들어질 때 DB 트리거가 자동으로 만든다.
  const { data, error } = await supabase
    .from("profiles")
    .select("id, nickname, school_code, role")
    .single();
  if (error) throw error;

  return profileSchema.parse(data);
}

export function clearProfileCache() {
  pending = null;
}

// 화면이 동시에 여러 번 불러도 익명 계정이 하나만 만들어지게 한다.
export function ensureProfile(): Promise<Profile> {
  pending ??= loadProfile().catch((error) => {
    pending = null;
    throw error;
  });
  return pending;
}
