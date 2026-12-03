import type { SourceTier } from "@/lib/stage";

// korea.kr은 정부가 운영하는 정책브리핑이다. briefing.example.com은 시연용 가상 정부 브리핑이다.
const OFFICIAL_DOMAIN_SUFFIXES = [".go.kr"];
const OFFICIAL_DOMAINS = ["korea.kr", "briefing.example.com"];
const FACTCHECK_DOMAINS = ["factcheck.snu.ac.kr"];

export function getSourceTier(
  domain: string,
  title: string,
  isOfficialStatement: boolean,
): SourceTier {
  if (isOfficialStatement || OFFICIAL_DOMAIN_SUFFIXES.some((suffix) => domain.endsWith(suffix)) ||
    OFFICIAL_DOMAINS.includes(domain)) {
    return "OFFICIAL";
  }
  if (title.includes("팩트체크") || FACTCHECK_DOMAINS.includes(domain)) return "FACTCHECK";
  return "PRESS";
}
