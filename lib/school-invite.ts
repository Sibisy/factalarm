// 학교 코드와 초대 메시지 (순수 함수)

export type School = { code: string; name: string };

export const SCHOOL_CODE_LENGTH = 6;
// 학생이 고칠 때는 영어 대문자와 숫자 6자리
export const SCHOOL_CODE_PATTERN = /^[A-Z0-9]{6}$/;
// 자동으로 채울 때는 헷갈리는 글자(0, O, 1, I)를 뺀다
const SUGGEST_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function normalizeSchoolCode(input: string): string {
  return input
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, SCHOOL_CODE_LENGTH);
}

// random은 0 이상 1 미만의 수를 돌려주는 함수 (시험할 때 바꿔 끼운다)
export function suggestSchoolCode(random: () => number = Math.random): string {
  return Array.from(
    { length: SCHOOL_CODE_LENGTH },
    () => SUGGEST_ALPHABET[Math.floor(random() * SUGGEST_ALPHABET.length)],
  ).join("");
}

// from: 초대한 사람 코드 (있으면 링크에 붙인다)
export function inviteUrl(origin: string, code: string, from: string | null = null): string {
  return from ? `${origin}/app/join/${code}?from=${encodeURIComponent(from)}` : `${origin}/app/join/${code}`;
}

export function inviteText({ name, code }: School): string {
  const who = name ? `${name} 친구들` : "친구들";
  return `${who}, 팩트알림 같이 해요! 학교 코드 ${code}를 넣고 우리 학교에서 도는 소문이 진짜인지 같이 확인해요.`;
}
