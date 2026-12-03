"use client";

import Link from "next/link";
import { SkeletonBar } from "../skeleton";
import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { getUsername } from "@/lib/account";
import {
  getPrivacySettings,
  getServerPrivacySettings,
  isBiometricAvailable,
  markUnlocked,
  PIN_PATTERN,
  registerBiometric,
  setPin,
  subscribePrivacy,
  turnOffLock,
  updatePrivacySettings,
} from "@/lib/privacy-mode";

function Switch({ on, onChange, label }: { on: boolean; onChange: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onChange}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? "bg-blue-700" : "bg-slate-300"}`}
    >
      <span className={`absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${on ? "translate-x-5" : ""}`} />
    </button>
  );
}

// 설정: 사생활 보호 모드와 앱 잠금 (이 폰에만 저장)
export function PrivacySettings() {
  const settings = useSyncExternalStore(subscribePrivacy, getPrivacySettings, getServerPrivacySettings);
  const [hasAccount, setHasAccount] = useState<boolean | undefined>(undefined);
  const [bioAvailable, setBioAvailable] = useState(false);
  const [setting, setSetting] = useState<"pin" | null>(null);
  const [pin1, setPin1] = useState("");
  const [pin2, setPin2] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    getUsername()
      .then((name) => setHasAccount(!!name))
      .catch(() => setHasAccount(false));
    isBiometricAvailable().then(setBioAvailable);
  }, []);

  async function savePin(event: FormEvent) {
    event.preventDefault();
    if (!PIN_PATTERN.test(pin1)) {
      setMessage("숫자 4자리로 정해 주세요.");
      return;
    }
    if (pin1 !== pin2) {
      setMessage("두 번 넣은 PIN이 달라요.");
      return;
    }
    await setPin(pin1);
    markUnlocked();
    setSetting(null);
    setPin1("");
    setPin2("");
    setMessage("PIN 잠금을 켰어요. 앱을 새로 열 때 PIN을 물어봐요.");
  }

  async function useBio() {
    setMessage(null);
    if (await registerBiometric()) {
      markUnlocked();
      setMessage("지문·얼굴 잠금을 켰어요.");
    } else {
      setMessage("지문·얼굴을 등록하지 못했어요. 폰에 지문이나 얼굴이 등록돼 있는지 확인해 주세요.");
    }
  }

  return (
    <section className="space-y-3">
      <div className="flex items-start justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-3.5">
        <div className="min-w-0">
          <p className="text-[15px] font-semibold text-slate-800">소문 가리기</p>
          <p className="mt-0.5 text-[13px] leading-5 text-slate-600">
            소문 문장을 흐리게 가리고, 꾹 누르는 동안만 보여줘요. 다른 앱으로 넘어가면 화면도 흐리게 덮어요.
          </p>
        </div>
        <Switch on={settings.blur} onChange={() => updatePrivacySettings({ blur: !settings.blur })} label="소문 가리기" />
      </div>

      <div className="rounded-2xl bg-slate-50 px-4 py-3.5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[15px] font-semibold text-slate-800">앱 잠금</p>
            <p className="mt-0.5 text-[13px] text-slate-600">
              {settings.lock === "pin" ? "PIN 4자리로 잠겨 있어요" : settings.lock === "bio" ? "지문·얼굴로 잠겨 있어요" : "꺼져 있어요"}
            </p>
          </div>
          {settings.lock && (
            <button
              type="button"
              onClick={() => {
                turnOffLock();
                setMessage("잠금을 껐어요.");
              }}
              className="shrink-0 rounded-lg bg-white px-3 py-1.5 text-[13px] font-semibold text-slate-700"
            >
              끄기
            </button>
          )}
        </div>

        {hasAccount === undefined ? (
          <SkeletonBar className="mt-3 h-11 w-full rounded-xl" />
        ) : hasAccount === false ? (
          <p className="mt-3 text-[13px] leading-5 text-slate-600">
            앱 잠금은 회원가입한 사람만 쓸 수 있어요. PIN을 잊었을 때 로그인 비밀번호로 풀어야 하거든요.{" "}
            <Link href="/app/signup" className="font-semibold text-blue-700">
              회원가입
            </Link>
          </p>
        ) : hasAccount && !settings.lock ? (
          setting === "pin" ? (
            <form onSubmit={savePin} className="mt-3 space-y-2">
              <input
                type="password"
                inputMode="numeric"
                autoComplete="off"
                maxLength={4}
                value={pin1}
                onChange={(e) => setPin1(e.target.value.replace(/\D/g, ""))}
                placeholder="PIN 4자리"
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-[16px] tracking-[0.5em]"
              />
              <input
                type="password"
                inputMode="numeric"
                autoComplete="off"
                maxLength={4}
                value={pin2}
                onChange={(e) => setPin2(e.target.value.replace(/\D/g, ""))}
                placeholder="한 번 더"
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-[16px] tracking-[0.5em]"
              />
              <div className="flex gap-2">
                <button type="button" onClick={() => setSetting(null)} className="h-11 flex-1 rounded-xl bg-white font-semibold text-slate-600">
                  취소
                </button>
                <button type="submit" className="h-11 flex-[2] rounded-xl bg-blue-700 font-bold text-white">
                  PIN으로 잠그기
                </button>
              </div>
            </form>
          ) : (
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setMessage(null);
                  setSetting("pin");
                }}
                className="h-11 flex-1 rounded-xl bg-white text-[14px] font-semibold text-slate-800"
              >
                PIN 4자리
              </button>
              {bioAvailable && (
                <button type="button" onClick={useBio} className="h-11 flex-1 rounded-xl bg-white text-[14px] font-semibold text-slate-800">
                  지문·얼굴
                </button>
              )}
            </div>
          )
        ) : null}

        <p className="mt-3 text-[12px] leading-5 text-slate-500">
          이 폰에서만 걸리는 잠금이에요. 지문·얼굴은 폰 밖으로 나가지 않고, PIN은 암호로 바꿔서 이 폰에만 저장해요. 친구가 잠깐 폰을
          봐도 안 보이게 해 주는 기능이고, 해킹을 막는 보안 기능은 아니에요.
        </p>
      </div>

      {message && <p className="text-[13px] text-slate-600">{message}</p>}
    </section>
  );
}
