import type { SourceTier } from "@/lib/stage";

const OFFICIAL_DOMAIN_SUFFIXES = [".go.kr"];
const FACTCHECK_DOMAINS = ["factcheck.snu.ac.kr"];

export function getSourceTier(
  domain: string,
  title: string,
  isOfficialStatement: boolean,
): SourceTier {
  if (isOfficialStatement || OFFICIAL_DOMAIN_SUFFIXES.some((suffix) => domain.endsWith(suffix))) {
    return "OFFICIAL";
  }
  if (title.includes("팩트체크") || FACTCHECK_DOMAINS.includes(domain)) return "FACTCHECK";
  return "PRESS";
}
