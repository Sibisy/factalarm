"use client";

// 사생활 보호 모드와 앱 잠금 (이 폰에만 저장한다. 서버로 보내지 않는다)
// - 사생활 보호: 소문 문장을 흐리게 가리고 꾹 누르는 동안만 보여준다. 다른 앱으로 가면 화면을 흐리게 덮는다.
// - 앱 잠금: 앱을 열 때 PIN 4자리 또는 지문·얼굴로 연다. 회원가입한 사람만 (PIN을 잊으면 비밀번호로 푼다).
// 친구가 잠깐 폰을 봐도 안 보이게 하는 기능이지, 해킹을 막는 보안 기능은 아니다.

export type LockType = "pin" | "bio";

export type PrivacySettings = {
  blur: boolean;
  lock: LockType | null;
  pinHash: string | null;
  pinSalt: string | null;
  credentialId: string | null;
};

const KEY = "factalarm:privacy";
const UNLOCKED_KEY = "factalarm:unlocked-at";
const DEFAULTS: PrivacySettings = { blur: false, lock: null, pinHash: null, pinSalt: null, credentialId: null };

const listeners = new Set<() => void>();
let current: PrivacySettings | null = null;

function read(): PrivacySettings {
  if (typeof window === "undefined") return DEFAULTS;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULTS;
    return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<PrivacySettings>) };
  } catch {
    return DEFAULTS;
  }
}

export function getPrivacySettings(): PrivacySettings {
  current ??= read();
  return current;
}

export function getServerPrivacySettings(): PrivacySettings {
  return DEFAULTS;
}

export function subscribePrivacy(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function updatePrivacySettings(patch: Partial<PrivacySettings>): void {
  current = { ...getPrivacySettings(), ...patch };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // 저장이 안 되는 브라우저면 이번에만 적용된다
  }
  listeners.forEach((l) => l());
}

// ───────── 잠금 풀린 시각 (탭을 새로 열면 다시 잠근다) ─────────

export function markUnlocked(): void {
  try {
    window.sessionStorage.setItem(UNLOCKED_KEY, String(Date.now()));
  } catch {
    // 무시
  }
}

export function clearUnlocked(): void {
  try {
    window.sessionStorage.removeItem(UNLOCKED_KEY);
  } catch {
    // 무시
  }
}

export function isUnlockedThisSession(): boolean {
  try {
    return window.sessionStorage.getItem(UNLOCKED_KEY) !== null;
  } catch {
    return false;
  }
}

// ───────── PIN (소금을 친 SHA-256으로 바꿔서 저장) ─────────

function toHex(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function randomHex(bytes: number): string {
  return toHex(crypto.getRandomValues(new Uint8Array(bytes)).buffer);
}

async function hashPin(pin: string, salt: string): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:${pin}`)));
}

export const PIN_PATTERN = /^\d{4}$/;

export async function setPin(pin: string): Promise<void> {
  const salt = randomHex(16);
  updatePrivacySettings({ lock: "pin", pinSalt: salt, pinHash: await hashPin(pin, salt), credentialId: null });
}

export async function checkPin(pin: string): Promise<boolean> {
  const { pinHash, pinSalt } = getPrivacySettings();
  if (!pinHash || !pinSalt) return false;
  return (await hashPin(pin, pinSalt)) === pinHash;
}

// ───────── 지문·얼굴 (폰에 등록된 것을 그대로 쓴다. 지문은 폰 밖으로 나가지 않는다) ─────────

function toBase64(buffer: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)));
}

function fromBase64(text: string): Uint8Array<ArrayBuffer> {
  const bytes = atob(text);
  const out = new Uint8Array(new ArrayBuffer(bytes.length));
  for (let i = 0; i < bytes.length; i++) out[i] = bytes.charCodeAt(i);
  return out;
}

export async function isBiometricAvailable(): Promise<boolean> {
  try {
    return (
      typeof window !== "undefined" &&
      "PublicKeyCredential" in window &&
      (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())
    );
  } catch {
    return false;
  }
}

export async function registerBiometric(): Promise<boolean> {
  try {
    const credential = (await navigator.credentials.create({
      publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        rp: { name: "팩트알림", id: location.hostname },
        user: { id: crypto.getRandomValues(new Uint8Array(16)), name: "factalarm-lock", displayName: "팩트알림 잠금" },
        pubKeyCredParams: [
          { type: "public-key", alg: -7 },
          { type: "public-key", alg: -257 },
        ],
        authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "discouraged" },
        timeout: 60_000,
      },
    })) as PublicKeyCredential | null;
    if (!credential) return false;
    updatePrivacySettings({ lock: "bio", credentialId: toBase64(credential.rawId), pinHash: null, pinSalt: null });
    return true;
  } catch (error) {
    console.error("지문·얼굴 등록 실패", error);
    return false;
  }
}

export async function unlockWithBiometric(): Promise<boolean> {
  const { credentialId } = getPrivacySettings();
  if (!credentialId) return false;
  try {
    const result = await navigator.credentials.get({
      publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        allowCredentials: [{ type: "public-key", id: fromBase64(credentialId) }],
        userVerification: "required",
        timeout: 60_000,
      },
    });
    return result !== null;
  } catch (error) {
    console.error("지문·얼굴 확인 실패", error);
    return false;
  }
}

export function turnOffLock(): void {
  updatePrivacySettings({ lock: null, pinHash: null, pinSalt: null, credentialId: null });
}
