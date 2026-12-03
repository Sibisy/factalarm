"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createRecoveryCode, redeemRecoveryCode } from "@/lib/community";
import { isValidRecoveryCode } from "@/lib/recovery";

export function RecoverySection() {
  const router = useRouter();
  const [code, setCode] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  async function handleCreate() {
    setWorking(true);
    setMessage(null);
    try {
      setCode(await createRecoveryCode());
    } catch (error) {
      console.error("복구 코드 만들기 실패", error);
      setMessage("코드를 못 만들었어요. 조금 있다가 다시 해 주세요.");
    } finally {
      setWorking(false);
    }
  }

  async function handleRedeem(event: FormEvent) {
    event.preventDefault();
    if (!isValidRecoveryCode(input)) {
      setMessage("코드를 다시 확인해 주세요.");
      return;
    }

    setWorking(true);
    setMessage(null);
    try {
      if (await redeemRecoveryCode(input)) {
        router.push("/app");
        return;
      }
      setMessage("맞지 않거나 이미 사용한 코드예요.");
    } catch (error) {
      console.error("기록 옮기기 실패", error);
      setMessage("기록을 못 옮겼어요. 조금 있다가 다시 해 주세요.");
    }
    setWorking(false);
  }

  return (
    <section className="space-y-6">
      <div>
        <h2 className="type-h2">기록 옮기기 (복구 코드)</h2>
        <p className="mt-1 text-sm text-slate-600">
          가입하지 않고 쓰는 중이라면, 폰을 바꿀 때 이 코드로 기록을 옮겨요. 코드는 한 번만 보여 주니까 꼭 적어 두고,
          다른 사람한테는 알려 주지 마세요.
        </p>
        {code ? (
          <p className="mt-3 rounded-xl bg-slate-100 px-4 py-4 text-center font-mono text-xl font-bold">
            {code}
          </p>
        ) : (
          <button
            type="button"
            disabled={working}
            onClick={handleCreate}
            className="mt-3 w-full rounded-xl bg-slate-100 py-3 font-bold text-slate-800 disabled:opacity-50"
          >
            복구 코드 만들기
          </button>
        )}
      </div>

      <form onSubmit={handleRedeem}>
        <label className="block">
          <span className="font-semibold">다른 폰의 기록 가져오기</span>
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            autoComplete="off"
            placeholder="XXXX-XXXX-XXXX"
            className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 uppercase"
          />
        </label>
        <button
          type="submit"
          disabled={working}
          className="mt-3 w-full rounded-xl bg-slate-100 py-3 font-bold text-slate-800 disabled:opacity-50"
        >
          기록 가져오기
        </button>
      </form>

      {message && (
        <p role="alert" className="rounded-xl bg-amber-100 px-4 py-3 text-sm text-amber-900">
          {message}
        </p>
      )}
    </section>
  );
}
