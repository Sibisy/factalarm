import { z } from "zod";

// 아이디·비밀번호 규칙. 화면(실시간 안내)과 서버(검증)가 같이 쓴다.

export const USERNAME_PATTERN = /^[a-z0-9_]{4,20}$/;
const MIN_PASSWORD = 8;
const MAX_PASSWORD = 64;

// 이메일은 받지 않는다. Supabase Auth가 이메일 형식을 요구해서, 절대 배달되지 않는 주소(.invalid)를 쓴다.
const CREDENTIAL_DOMAIN = "factalarm.invalid";

export function normalizeUsername(input: string): string {
  return input.trim().toLowerCase();
}

export function toCredentialEmail(username: string): string {
  return `${normalizeUsername(username)}@${CREDENTIAL_DOMAIN}`;
}

export type UsernameProblem = "short" | "long" | "chars" | null;

export function getUsernameProblem(input: string): UsernameProblem {
  const name = normalizeUsername(input);
  if (name.length < 4) return "short";
  if (name.length > 20) return "long";
  if (!USERNAME_PATTERN.test(name)) return "chars";
  return null;
}

export const USERNAME_MESSAGES: Record<Exclude<UsernameProblem, null>, string> = {
  short: "4자 이상 입력해 주세요",
  long: "20자까지 쓸 수 있어요",
  chars: "영어 소문자, 숫자, 밑줄(_)만 쓸 수 있어요",
};

export type PasswordChecks = { length: boolean; letter: boolean; number: boolean };

export function getPasswordChecks(password: string): PasswordChecks {
  return {
    length: password.length >= MIN_PASSWORD && password.length <= MAX_PASSWORD,
    letter: /[a-zA-Z]/.test(password),
    number: /[0-9]/.test(password),
  };
}

export function isValidPassword(password: string): boolean {
  return Object.values(getPasswordChecks(password)).every(Boolean);
}

export const credentialsSchema = z.object({
  username: z
    .string()
    .transform(normalizeUsername)
    .refine((name) => USERNAME_PATTERN.test(name)),
  password: z.string().min(1).max(MAX_PASSWORD),
});

export const signupSchema = credentialsSchema.refine(({ password }) => isValidPassword(password));
