import "server-only";
import { normalizeSchoolCode, SCHOOL_CODE_PATTERN, type School } from "./school-invite";
import { createAdminClient } from "./supabase/admin";

// 초대 링크 미리보기(카톡)는 로그인 없이 열리므로 서버에서 학교 이름만 찾는다.
export async function getSchoolByCode(code: string): Promise<School | null> {
  const normalized = normalizeSchoolCode(code);
  if (!SCHOOL_CODE_PATTERN.test(normalized)) return null;
  const { data, error } = await createAdminClient()
    .from("schools")
    .select("code, name")
    .eq("code", normalized)
    .eq("hidden", false) // 숨긴 학교는 초대 링크로도 못 들어온다
    .maybeSingle();
  if (error) throw error;
  return data;
}
