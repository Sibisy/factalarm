export const CATEGORIES = [
  { value: "death_health", label: "사망·건강설", template: "○○○이(가) 사망했다" },
  { value: "law_policy", label: "법·제도", template: "○○ 법이 바뀌어 ○○해야 한다" },
  { value: "product", label: "제품 효과", template: "○○을(를) 쓰면 ○○ 효과가 있다" },
  { value: "incident", label: "사건·사고", template: "○○에서 ○○ 사고가 났다" },
  { value: "other", label: "기타", template: "" },
] as const;

export type Category = (typeof CATEGORIES)[number]["value"];
