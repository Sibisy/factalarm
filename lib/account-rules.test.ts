import { describe, expect, it } from "vitest";
import {
  credentialsSchema,
  getPasswordChecks,
  getUsernameProblem,
  isValidPassword,
  signupSchema,
  toCredentialEmail,
} from "./account-rules";

describe("getUsernameProblem", () => {
  it("규칙에 맞으면 문제가 없다", () => {
    expect(getUsernameProblem("fact_01")).toBeNull();
  });

  it("대문자와 앞뒤 공백은 고쳐서 본다", () => {
    expect(getUsernameProblem("  Gaon2026 ")).toBeNull();
  });

  it("짧거나 길거나 다른 글자가 있으면 알려준다", () => {
    expect(getUsernameProblem("abc")).toBe("short");
    expect(getUsernameProblem("a".repeat(21))).toBe("long");
    expect(getUsernameProblem("가온가온")).toBe("chars");
    expect(getUsernameProblem("gaon.park")).toBe("chars");
  });
});

describe("비밀번호", () => {
  it("8자 이상, 영문, 숫자를 각각 확인한다", () => {
    expect(getPasswordChecks("abc")).toEqual({ length: false, letter: true, number: false });
    expect(getPasswordChecks("12345678")).toEqual({ length: true, letter: false, number: true });
    expect(isValidPassword("fact2026!")).toBe(true);
  });
});

describe("toCredentialEmail", () => {
  it("배달되지 않는 주소로 바꾼다", () => {
    expect(toCredentialEmail(" Gaon_01 ")).toBe("gaon_01@factalarm.invalid");
  });
});

describe("schemas", () => {
  it("로그인은 비밀번호 규칙을 다시 보지 않는다", () => {
    expect(credentialsSchema.safeParse({ username: "gaon01", password: "x" }).success).toBe(true);
  });

  it("가입은 비밀번호 규칙을 지켜야 한다", () => {
    expect(signupSchema.safeParse({ username: "gaon01", password: "short1" }).success).toBe(false);
    expect(signupSchema.safeParse({ username: "gaon01", password: "longenough1" }).success).toBe(true);
  });

  it("아이디는 소문자로 바꿔서 받는다", () => {
    const parsed = credentialsSchema.parse({ username: "GAON01", password: "x" });
    expect(parsed.username).toBe("gaon01");
  });
});
