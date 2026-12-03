"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import {
  getPasswordChecks,
  getUsernameProblem,
  normalizeUsername,
  USERNAME_MESSAGES,
} from "@/lib/account-rules";
import { checkUsername, getUsername, signUp, type UsernameStatus } from "@/lib/account";
import { CheckItem, PasswordField, SubmitButton, TextField } from "./account-fields";
import { AlreadyLoggedIn } from "./account-status";

const CHECK_DELAY_MS = 400;

export function SignupForm() {
  const [current, setCurrent] = useState<string | null | undefined>(undefined);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [checked, setChecked] = useState<{ name: string; status: UsernameStatus } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const [joined, setJoined] = useState<string | null>(null);

  useEffect(() => {
    getUsername()
      .then(setCurrent)
      .catch(() => setCurrent(null));
  }, []);

  const name = normalizeUsername(username);
  const problem = name ? getUsernameProblem(name) : null;

  // 입력을 멈추면 아이디를 쓸 수 있는지 바로 확인한다.
  useEffect(() => {
    if (!name || getUsernameProblem(name)) return;
    const timer = setTimeout(() => {
      checkUsername(name)
        .then((status) => setChecked({ name, status }))
        .catch(() => setChecked({ name, status: "unknown" }));
    }, CHECK_DELAY_MS);
    return () => clearTimeout(timer);
  }, [name]);

  const status = checked?.name === name ? checked.status : null;
  const checks = getPasswordChecks(password);
  const passwordOk = checks.length && checks.letter && checks.number;
  const confirmOk = confirm.length > 0 && confirm === password;
  const canSubmit = !problem && status === "available" && passwordOk && confirmOk && !working;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!canSubmit) return;
    setWorking(true);
    setError(null);
    const result = await signUp(name, password).catch(() => "failed" as const);
    if (result === "ok") {
      setJoined(name);
      return;
    }
    if (result === "username_taken") {
      setChecked({ name, status: "taken" });
    } else if (result === "signup_paused") {
      setError("지금은 관리자가 회원가입을 잠시 멈춰 뒀어요. 가입 없이도 쓸 수 있어요.");
    } else if (result === "already_has_account") {
      setError("이미 로그인돼 있어요.");
    } else {
      setError("가입이 안 됐어요. 조금 있다가 다시 해 주세요.");
    }
    setWorking(false);
  }

  if (joined) return <Joined username={joined} />;
  if (current === undefined) return null;
  if (current) return <AlreadyLoggedIn username={current} />;

  const usernameHint = problem ? (
    <span className="text-red-500">{USERNAME_MESSAGES[problem]}</span>
  ) : !name ? (
    <span className="text-slate-500">영어 소문자, 숫자, 밑줄(_)로 4~20자</span>
  ) : status === "available" ? (
    <span className="text-blue-700">쓸 수 있는 아이디예요</span>
  ) : status === "taken" ? (
    <span className="text-red-500">이미 누가 쓰고 있는 아이디예요</span>
  ) : status === "unknown" ? (
    <span className="text-slate-600">확인이 안 됐어요. 잠시 뒤 다시 입력해 주세요.</span>
  ) : (
    <span className="text-slate-500">확인하는 중</span>
  );

  return (
    <div className="pt-4">
      <h1 className="text-[26px] leading-snug font-bold">회원가입</h1>
      <p className="mt-2 text-[15px] text-slate-600">아이디와 비밀번호만 있으면 돼요</p>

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
          placeholder="예: fact_check01"
          invalid={Boolean(problem) || status === "taken"}
          hint={usernameHint}
        />
        <PasswordField
          label="비밀번호"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
          maxLength={64}
          placeholder="비밀번호 입력"
          hint={
            <span className="flex gap-3">
              <CheckItem ok={checks.length}>8자 이상</CheckItem>
              <CheckItem ok={checks.letter}>영문</CheckItem>
              <CheckItem ok={checks.number}>숫자</CheckItem>
            </span>
          }
        />
        <PasswordField
          label="비밀번호 확인"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          autoComplete="new-password"
          maxLength={64}
          placeholder="한 번 더 입력"
          invalid={confirm.length > 0 && !confirmOk}
          hint={
            confirm.length > 0 && !confirmOk ? (
              <span className="text-red-500">비밀번호가 서로 달라요</span>
            ) : null
          }
        />
        {error && (
          <p role="alert" className="text-[14px] font-medium text-red-500">
            {error}
          </p>
        )}
        <div className="pt-2">
          <SubmitButton disabled={!canSubmit}>{working ? "가입하는 중" : "가입하기"}</SubmitButton>
        </div>
      </form>

      <p className="mt-6 text-center text-[14px] text-slate-600">
        이미 계정이 있나요?{" "}
        <Link href="/login" className="font-semibold text-blue-700">
          로그인
        </Link>
      </p>

      <ul className="mt-10 space-y-1.5 rounded-xl bg-slate-100 px-4 py-3 text-[13px] leading-relaxed break-keep text-slate-600">
        <li>이메일, 전화번호, 실명은 받지 않아요.</li>
        <li>비밀번호는 암호화해서 보관하기 때문에 우리도 볼 수 없어요.</li>
        <li>아이디는 다른 사람에게 보이지 않아요. 게시판에는 닉네임만 보여요.</li>
        <li>지금까지 이 폰에서 등록한 기록은 새 계정에 그대로 남아요.</li>
      </ul>
    </div>
  );
}

function Joined({ username }: { username: string }) {
  return (
    <div className="pt-4">
      <h1 className="text-[26px] leading-snug font-bold">
        가입했어요
      </h1>
      <p className="mt-2 text-[15px] text-slate-600">
        이제 다른 폰에서도 {username} 아이디로 로그인하면 기록을 그대로 볼 수 있어요.
      </p>
      <Link
        href="/"
        className="mt-8 flex h-14 items-center justify-center rounded-2xl bg-blue-700 text-[17px] font-semibold text-white"
      >
        홈으로
      </Link>
    </div>
  );
}
