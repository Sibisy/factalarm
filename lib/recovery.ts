// 헷갈리는 글자(0, O, 1, I)를 뺀 32글자. 12자리면 약 60비트라 찍어서 맞히기 어렵다.
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const CODE_LENGTH = 12;
const GROUP_LENGTH = 4;

export function formatRecoveryCode(bytes: Uint8Array): string {
  const code = [...bytes].map((byte) => ALPHABET[byte % ALPHABET.length]).join("");
  return code.match(new RegExp(`.{1,${GROUP_LENGTH}}`, "g"))?.join("-") ?? "";
}

export function generateRecoveryCode(): string {
  return formatRecoveryCode(crypto.getRandomValues(new Uint8Array(CODE_LENGTH)));
}

export function normalizeRecoveryCode(input: string): string {
  return input.replace(/[\s-]/g, "").toUpperCase();
}

export function isValidRecoveryCode(input: string): boolean {
  const code = normalizeRecoveryCode(input);
  return code.length === CODE_LENGTH && [...code].every((char) => ALPHABET.includes(char));
}

export async function hashRecoveryCode(input: string): Promise<string> {
  const data = new TextEncoder().encode(normalizeRecoveryCode(input));
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
