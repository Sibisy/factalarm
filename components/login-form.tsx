"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { getUsername, logIn } from "@/lib/account";
import { PasswordField, SubmitButton, TextField } from "./account-fields";
import { AlreadyLoggedIn } from "./account-status";

const ERRORS = {
  wrong_credentials: "아이디나 비밀번호가 맞지 않아요.",
  already_has_account: "이미 로그인돼 있어요. 설정에서 로그아웃한 뒤 다시 해 주세요.",
  failed: "로그인이 안 됐어요. 조금 있다가 다시 해 주세요.",
  signup_paused: "로그인이 안 됐어요. 조금 있다가 다시 해 주세요.", // 로그인에서는 나오지 않는다
} as const;

export function LoginForm() {
  const router = useRouter();
  const [current, setCurrent] = useState<string | null | undefined>(undefined);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  useEffect(() => {
    getUsername()
      .then(setCurrent)
      .catch(() => setCurrent(null));
  }, []);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setWorking(true);
    setError(null);
    const result = await logIn(username, password).catch(() => "failed" as const);
    if (result === "ok") {
      router.replace("/");
      router.refresh();
      return;
    }
    setError(result === "username_taken" ? ERRORS.failed : ERRORS[result]);
    setWorking(false);
  }

  if (current === undefined) return null;
  if (current) return <AlreadyLoggedIn username={current} />;

  return (
    <div className="pt-4">
      <h1 className="text-[26px] leading-snug font-bold">아이디로 로그인</h1>
      <p className="mt-2 text-[15px] text-slate-600">다른 폰에서도 내 기록을 그대로 볼 수 있어요</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <TextField
          label="아이디"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={20}
          placeholder="아이디 입력"
        />
        <PasswordField
          label="비밀번호"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          maxLength={64}
          placeholder="비밀번호 입력"
        />
        {error && (
          <p role="alert" className="text-[14px] font-medium text-red-500">
            {error}
          </p>
        )}
        <div className="pt-2">
          <SubmitButton disabled={working || !username.trim() || !password}>
            {working ? "확인하는 중" : "로그인"}
          </SubmitButton>
        </div>
      </form>

      <p className="mt-6 text-center text-[14px] text-slate-600">
        아직 계정이 없나요?{" "}
        <Link href="/signup" className="font-semibold text-blue-700">
          회원가입
        </Link>
      </p>

      <p className="mt-10 rounded-xl bg-slate-100 px-4 py-3 text-[13px] leading-relaxed text-slate-600">
        로그인하면 이 폰에서 등록한 기록도 계정으로 합쳐져요.
      </p>

      <div className="mt-8 text-center">
        <Link href="/admin" className="text-[13px] font-medium text-slate-500 underline-offset-2 hover:underline">
          관리자 로그인
        </Link>
      </div>
    </div>
  );
}
