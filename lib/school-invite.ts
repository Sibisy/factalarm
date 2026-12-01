// 학교 코드와 초대 메시지 (순수 함수)

export type School = { code: string; name: string };

// 헷갈리는 글자(0, O, 1, I)는 빼고 5자리
export const SCHOOL_CODE_PATTERN = /^[A-Z2-9]{5}$/;

export function normalizeSchoolCode(input: string): string {
  return input.replace(/\s/g, "").toUpperCase();
}

export function inviteUrl(origin: string, code: string): string {
  return `${origin}/join/${code}`;
}

export function inviteText({ name, code }: School): string {
  const who = name ? `${name} 친구들` : "친구들";
  return `${who}, 팩트알림 같이 해요! 학교 코드 ${code}를 넣고 우리 학교에서 도는 소문이 진짜인지 같이 확인해요.`;
}
