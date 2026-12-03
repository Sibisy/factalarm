"use client";

import Image from "next/image";
import { useEffect, useEffectEvent, useState, useSyncExternalStore, type FormEvent } from "react";
import {
  checkPin,
  clearUnlocked,
  getPrivacySettings,
  getServerPrivacySettings,
  isUnlockedThisSession,
  markUnlocked,
  subscribePrivacy,
  turnOffLock,
  unlockWithBiometric,
} from "@/lib/privacy-mode";

// 다른 앱에 갔다가 이 시간보다 오래 있다 오면 다시 잠근다
const RELOCK_AFTER_MS = 60_000;
const MAX_TRIES = 5;
const WAIT_MS = 30_000;

// 버튼을 누른 순간의 시각 (화면 그리기와 상관없음)
function currentTime(): number {
  return Date.now();
}

// 앱 전체를 덮는 보호막
// - 사생활 보호 모드: 다른 앱으로 넘어가면 화면을 흐리게 덮는다 (최근 앱 화면에서 안 보이게)
// - 앱 잠금: 앱을 열 때, 오래 나갔다 왔을 때 잠금 화면을 띄운다
export function PrivacyShield() {
  const settings = useSyncExternalStore(subscribePrivacy, getPrivacySettings, getServerPrivacySettings);
  const [away, setAway] = useState(false);
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    // 첫 화면: 잠금을 켰고 이번에 아직 안 풀었으면 잠근다
    const first = setTimeout(() => {
      if (getPrivacySettings().lock && !isUnlockedThisSession()) setLocked(true);
      else document.documentElement.classList.remove("fa-locked");
    }, 0);

    let hiddenAt = 0;
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
        setAway(true);
      } else {
        setAway(false);
        if (getPrivacySettings().lock && Date.now() - hiddenAt > RELOCK_AFTER_MS) {
          clearUnlocked();
          setLocked(true);
        }
      }
    };
    const onBlur = () => setAway(true);
    const onFocus = () => setAway(false);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onBlur);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    return () => {
      clearTimeout(first);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onBlur);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  if (locked && settings.lock) {
    return (
      <LockScreen
        type={settings.lock}
        onUnlocked={() => {
          markUnlocked();
          document.documentElement.classList.remove("fa-locked");
          setLocked(false);
        }}
      />
    );
  }

  if (away && (settings.blur || settings.lock)) {
    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-white/60 backdrop-blur-2xl">
        <Image src="/icons/icon-192.png" alt="" width={56} height={56} className="rounded-2xl opacity-80" />
      </div>
    );
  }
  return null;
}

function LockScreen({ type, onUnlocked }: { type: "pin" | "bio"; onUnlocked: () => void }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  const [waitUntil, setWaitUntil] = useState(0);
  const [mode, setMode] = useState<"main" | "password">("main");
  const [password, setPassword] = useState("");
  const [working, setWorking] = useState(false);

  async function bio() {
    setError(null);
    if (await unlockWithBiometric()) onUnlocked();
    else setError("확인하지 못했어요. 다시 해 주세요.");
  }

  useEffect(() => {
    if (type !== "bio") return;
    const t = setTimeout(() => {
      void bio();
    }, 300);
    return () => clearTimeout(t);
    // 잠금 화면이 뜰 때 한 번만 지문·얼굴을 띄운다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 키보드로 누른 키를 화면 버튼에도 잠깐 눌린 것처럼 보여준다
  const [flash, setFlash] = useState<string | null>(null);

  async function press(digit: string) {
    // 4자리를 확인하는 동안 들어온 키는 무시한다
    if (pin.length >= 4) return;
    if (currentTime() < waitUntil) {
      setError(`잠깐 기다렸다가 다시 해 주세요.`);
      return;
    }
    const next = (pin + digit).slice(0, 4);
    setPin(next);
    setError(null);
    if (next.length < 4) return;
    if (await checkPin(next)) {
      onUnlocked();
      return;
    }
    const count = tries + 1;
    setTries(count);
    setPin("");
    if (count >= MAX_TRIES) {
      setWaitUntil(currentTime() + WAIT_MS);
      setTries(0);
      setError("5번 틀렸어요. 30초 뒤에 다시 해 주세요.");
    } else {
      setError(`PIN이 맞지 않아요. (${count}/${MAX_TRIES})`);
    }
  }

  // 컴퓨터에서는 숫자 키(키패드 포함)로 누르고, Backspace로 지운다
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    let key: string | null = null;
    if (/^[0-9]$/.test(event.key)) key = event.key;
    else if (event.key === "Backspace" || event.key === "Delete") key = "⌫";
    if (!key) return;
    event.preventDefault();
    setFlash(key);
    setTimeout(() => setFlash(null), 120);
    if (key === "⌫") setPin((p) => p.slice(0, -1));
    else void press(key);
  });

  useEffect(() => {
    if (type !== "pin" || mode !== "main") return;
    const listener = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [type, mode]);

  async function submitPassword(event: FormEvent) {
    event.preventDefault();
    setWorking(true);
    setError(null);
    const response = await fetch("/api/account/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    }).catch(() => null);
    setWorking(false);
    if (response?.ok) {
      // 비밀번호로 풀면 잠금을 끈다. 설정에서 새로 켜면 된다.
      turnOffLock();
      onUnlocked();
    } else {
      setError("비밀번호가 맞지 않아요.");
    }
  }

  return (
    <div className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-slate-950 px-8 text-white">
      <Image src="/icons/icon-192.png" alt="" width={56} height={56} className="rounded-2xl" />
      <h1 className="type-h1 mt-4">팩트알림이 잠겨 있어요</h1>

      {mode === "password" ? (
        <form onSubmit={submitPassword} className="mt-6 w-full max-w-xs space-y-3">
          <p className="text-center text-[13px] text-slate-500">로그인 비밀번호로 열면 잠금이 꺼져요</p>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            placeholder="비밀번호"
            className="h-12 w-full rounded-xl bg-white/10 px-4 text-[16px] text-white outline-none placeholder:text-slate-500 focus:bg-white/15"
          />
          <button
            type="submit"
            disabled={working || !password}
            className="h-12 w-full rounded-xl bg-blue-700 text-[16px] font-bold disabled:opacity-50"
          >
            {working ? "확인하는 중" : "열기"}
          </button>
          <button type="button" onClick={() => setMode("main")} className="w-full py-2 text-[13px] text-slate-500">
            돌아가기
          </button>
        </form>
      ) : type === "bio" ? (
        <div className="mt-8 w-full max-w-xs space-y-3">
          <button type="button" onClick={bio} className="h-14 w-full rounded-2xl bg-blue-700 text-[16px] font-bold">
            지문·얼굴로 열기
          </button>
        </div>
      ) : (
        <div className="mt-6">
          <div className="flex justify-center gap-3" aria-label={`${pin.length}자리 입력함`}>
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={`h-3.5 w-3.5 rounded-full ${i < pin.length ? "bg-white" : "bg-white/20"}`} />
            ))}
          </div>
          <p className="mt-3 hidden text-center text-[12px] text-slate-500 md:block">키보드 숫자 키로도 넣을 수 있어요</p>
          <div className="mt-8 grid grid-cols-3 gap-3">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].map((key, i) =>
              key === "" ? (
                <span key={i} />
              ) : (
                <button
                  key={i}
                  type="button"
                  aria-label={key === "⌫" ? "지우기" : key}
                  onClick={() => (key === "⌫" ? setPin((p) => p.slice(0, -1)) : press(key))}
                  className={`h-16 w-16 rounded-full text-[24px] font-semibold active:bg-white/25 ${flash === key ? "bg-white/25" : "bg-white/10"}`}
                >
                  {key}
                </button>
              ),
            )}
          </div>
        </div>
      )}

      {error && <p className="mt-4 text-center text-[13px] text-amber-300">{error}</p>}
      {mode === "main" && (
        <button type="button" onClick={() => setMode("password")} className="mt-6 text-[13px] text-slate-500 underline underline-offset-2">
          {type === "pin" ? "PIN을 잊었어요" : "다른 방법으로 열기"}
        </button>
      )}
    </div>
  );
}
