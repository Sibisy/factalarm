// AI가 쓴 글을 화면에 보여주기 전에 마크다운 기호와 따옴표를 걷어낸다.
const QUOTES = /["'“”‘’「」『』`]/g;
const EMPHASIS = /(\*\*|__|\*|~~)/g;
const LINE_MARKERS = /^\s*(#{1,6}\s+|>\s*|[-*+]\s+|\d+\.\s+)/gm;

export function toPlainText(text: string): string {
  return text
    .replace(LINE_MARKERS, "")
    .replace(EMPHASIS, "")
    .replace(QUOTES, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\s*\n\s*/g, " ")
    .trim();
}
