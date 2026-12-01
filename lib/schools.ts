import { z } from "zod";
import { clearProfileCache, ensureProfile } from "./auth";
import {
  inviteText,
  inviteUrl,
  normalizeSchoolCode,
  SCHOOL_CODE_PATTERN,
  type School,
} from "./school-invite";
import { createClient } from "./supabase/client";

// 학교 코드: 만들기, 들어가기, 나가기, 친구 초대

export {
  inviteText,
  inviteUrl,
  normalizeSchoolCode,
  SCHOOL_CODE_LENGTH,
  suggestSchoolCode,
  type School,
} from "./school-invite";

export async function getMySchool(): Promise<School | null> {
  const profile = await ensureProfile();
  if (!profile.school_code) return null;
  const school = await findSchool(profile.school_code);
  // 예전에 직접 적어 둔 코드는 이름이 없다.
  return school ?? { code: profile.school_code, name: "" };
}

export async function findSchool(code: string): Promise<School | null> {
  const normalized = normalizeSchoolCode(code);
  if (!SCHOOL_CODE_PATTERN.test(normalized)) return null;
  await ensureProfile();
  const { data, error } = await createClient()
    .from("schools")
    .select("code, name")
    .eq("code", normalized)
    .maybeSingle();
  if (error) throw error;
  return data ? z.object({ code: z.string(), name: z.string() }).parse(data) : null;
}

export type CreateResult =
  | { status: "created" | "existed"; school: School }
  | { status: "too_many" | "invalid_name" | "invalid_code" | "code_taken" | "failed" };

export async function createSchool(name: string, code: string): Promise<CreateResult> {
  await ensureProfile();
  const { data, error } = await createClient().rpc("create_school", {
    p_name: name,
    p_code: normalizeSchoolCode(code),
  });
  if (error) {
    for (const status of ["too_many", "invalid_name", "invalid_code", "code_taken"] as const) {
      if (error.message.includes(status)) return { status };
    }
    return { status: "failed" };
  }
  const [row] = z.array(z.object({ code: z.string(), name: z.string(), existed: z.boolean() })).parse(data);
  if (!row.existed) clearProfileCache();
  return { status: row.existed ? "existed" : "created", school: { code: row.code, name: row.name } };
}

export async function joinSchool(code: string): Promise<School | null> {
  await ensureProfile();
  const normalized = normalizeSchoolCode(code);
  const { data, error } = await createClient().rpc("join_school", { p_code: normalized });
  if (error) {
    if (error.message.includes("no_such_school")) return null;
    throw error;
  }
  clearProfileCache();
  return { code: normalized, name: z.string().parse(data) };
}

export async function leaveSchool(): Promise<void> {
  await ensureProfile();
  const { error } = await createClient().rpc("join_school", { p_code: null });
  if (error) throw error;
  clearProfileCache();
}

export type ShareResult = "shared" | "copied" | "cancelled" | "failed";

// 폰 공유창(카톡 등)으로 초대 메시지를 보낸다. 공유창이 없으면 복사한다.
export async function shareInvite(school: School): Promise<ShareResult> {
  const url = inviteUrl(location.origin, school.code);
  const text = inviteText(school);
  try {
    if (navigator.share) {
      await navigator.share({ title: `${school.name} 팩트알림`, text, url });
      return "shared";
    }
    await navigator.clipboard.writeText(`${text}\n${url}`);
    return "copied";
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return "cancelled";
    return "failed";
  }
}
