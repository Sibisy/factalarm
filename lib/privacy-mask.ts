// 개인정보 자동 가리기 (순수 함수)
// 소문 문장을 저장하기 전에 전화번호, 이메일, @아이디, 학번, 사람 이름을 "[전화번호]" 같은 말로 바꾼다.
// 사람 이름은 규칙으로 찾기 어려워서 서버가 AI로 찾은 이름을 names로 넘겨준다.

export type MaskKind = "phone" | "email" | "handle" | "student" | "name";

export const MASK_LABEL: Record<MaskKind, string> = {
  phone: "전화번호",
  email: "이메일",
  handle: "아이디",
  student: "학번",
  name: "이름",
};

export type MaskFinding = { kind: MaskKind; original: string };
export type MaskResult = { text: string; findings: MaskFinding[] };

// 순서가 중요하다: 이메일을 @아이디보다 먼저 찾는다
const RULES: { kind: MaskKind; pattern: RegExp }[] = [
  { kind: "email", pattern: /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g },
  { kind: "phone", pattern: /(?:\+82[-\s.]?|0)1[016789][-\s.]?\d{3,4}[-\s.]?\d{4}/g },
  { kind: "phone", pattern: /\b0\d{1,2}[-\s.]\d{3,4}[-\s.]\d{4}\b/g },
  { kind: "handle", pattern: /(?<![A-Za-z0-9._])@[A-Za-z0-9._]{2,30}/g },
  { kind: "student", pattern: /\d\s*학년\s*\d{1,2}\s*반\s*\d{1,2}\s*번/g },
  { kind: "student", pattern: /\d{1,2}\s*반\s*\d{1,2}\s*번/g },
  { kind: "student", pattern: /(?<!\d)20\d{6,8}(?!\d)/g },
  { kind: "student", pattern: /(?<!\d)[1-3][0-1]\d{3}(?!\d)(?=\s*(?:번|학번))/g },
];

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function maskPersonalInfo(input: string, names: string[] = []): MaskResult {
  let text = input;
  const findings: MaskFinding[] = [];

  for (const { kind, pattern } of RULES) {
    text = text.replace(pattern, (match) => {
      findings.push({ kind, original: match.trim() });
      return `[${MASK_LABEL[kind]}]`;
    });
  }

  // 긴 이름부터 바꿔야 "김철수"가 "철수"보다 먼저 가려진다
  const uniqueNames = [...new Set(names.map((n) => n.trim()).filter((n) => n.length >= 2 && n.length <= 10))].sort(
    (a, b) => b.length - a.length,
  );
  for (const name of uniqueNames) {
    const pattern = new RegExp(escapeRegExp(name), "g");
    if (!pattern.test(text)) continue;
    text = text.replace(pattern, () => {
      findings.push({ kind: "name", original: name });
      return `[${MASK_LABEL.name}]`;
    });
  }

  return { text, findings };
}
