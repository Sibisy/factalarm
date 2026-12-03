import "server-only";
import { z } from "zod";
import { currentStandings } from "./league/server";
import { createAdminClient } from "./supabase/admin";

// 관리자 학교 관리: 목록, 이름 바꾸기, 테스트 표시, 숨기기, 지우기 (마이그레이션 0018)

const schoolRowSchema = z.object({
  code: z.string(),
  name: z.string(),
  created_at: z.string(),
  created_by: z.string().nullable(),
  is_test: z.boolean(),
  hidden: z.boolean(),
});

export type AdminSchool = z.infer<typeof schoolRowSchema> & {
  creatorName: string | null; // 만든 사람 아이디 (가입 안 했으면 null)
  people: number; // 들어와 있는 사람 (가입 안 한 사람 포함)
  accounts: number; // 그중 회원가입한 사람
  place: number | null; // 이번 달 대항전 등수 (테스트·숨김이면 null)
};

export async function listSchools(): Promise<AdminSchool[]> {
  const admin = createAdminClient();
  const [schoolsRes, profilesRes, accountsRes, standings] = await Promise.all([
    admin.from("schools").select("code, name, created_at, created_by, is_test, hidden").order("created_at", { ascending: false }),
    admin.from("profiles").select("id, school_code").not("school_code", "is", null),
    admin.from("profile_accounts").select("profile_id, username"),
    currentStandings(),
  ]);
  for (const res of [schoolsRes, profilesRes, accountsRes]) if (res.error) throw res.error;

  const schools = z.array(schoolRowSchema).parse(schoolsRes.data);
  const profiles = (profilesRes.data ?? []) as { id: string; school_code: string }[];
  const usernames = new Map(
    ((accountsRes.data ?? []) as { profile_id: string; username: string }[]).map((a) => [a.profile_id, a.username]),
  );
  const places = new Map(standings.map((s) => [s.code, s.place]));

  return schools.map((school) => {
    const members = profiles.filter((p) => p.school_code === school.code);
    return {
      ...school,
      creatorName: school.created_by ? (usernames.get(school.created_by) ?? null) : null,
      people: members.length,
      accounts: members.filter((p) => usernames.has(p.id)).length,
      place: places.get(school.code) ?? null,
    };
  });
}

export type SchoolUpdate = { name: string } | { isTest: boolean } | { hidden: boolean };

// 결과: ok, 없는 학교, 같은 이름이 이미 있음, 이름 길이 틀림
export async function updateSchool(
  code: string,
  update: SchoolUpdate,
): Promise<"ok" | "not_found" | "name_taken" | "invalid_name"> {
  const admin = createAdminClient();
  let patch: Record<string, unknown>;
  if ("name" in update) {
    // 학교 만들기와 같은 규칙: 띄어쓰기 정리, 2~30자, 띄어쓰기·대소문자 무시하고 같은 이름 금지
    const name = update.name.replace(/\s+/g, " ").trim();
    if (name.length < 2 || name.length > 30) return "invalid_name";
    patch = { name, name_key: name.replace(/\s+/g, "").toLowerCase() };
  } else if ("isTest" in update) {
    patch = { is_test: update.isTest };
  } else {
    patch = { hidden: update.hidden };
  }

  const { data, error } = await admin.from("schools").update(patch).eq("code", code).select("code");
  if (error) {
    if (error.code === "23505") return "name_taken";
    throw error;
  }
  return data && data.length > 0 ? "ok" : "not_found";
}

// 학교를 지운다. 들어와 있던 학생 수를 돌려준다 (그 학생들은 학교 없음이 된다).
export async function deleteSchool(code: string): Promise<number | null> {
  const { data, error } = await createAdminClient().rpc("admin_delete_school", { p_code: code });
  if (error) {
    if (error.message.includes("no_such_school")) return null;
    throw error;
  }
  return z.number().parse(data);
}
