import { z } from "zod";
import { countIndependentSources } from "./clusters";
import { SIGNAL_CODES } from "./correction";

// 등록 직후 "바로 확인": 소문을 작은 주장으로 나누고, 이미 나온 기사와 맞춰 본다.
// AI는 기사 번호만 고르고, 꼬리표는 아래 순수 함수가 기사 수로 정한다.

const noVerdict = (text: string) => !/거짓|가짜/.test(text);

export const breakdownDraftSchema = z.object({
  parts: z
    .array(
      z.object({
        text: z.string().min(1).max(60).refine(noVerdict, "단정 표현 금지"),
        supports: z.array(z.number().int()),
        refutes: z.array(z.number().int()),
      }),
    )
    .min(1)
    .max(4),
  signals: z.array(z.enum(SIGNAL_CODES)).max(3),
});

export type BreakdownDraft = z.infer<typeof breakdownDraftSchema>;

export const PART_STATUSES = ["supported", "refuted", "mixed", "unknown"] as const;
export type PartStatus = (typeof PART_STATUSES)[number];

const sourceSchema = z.object({
  title: z.string(),
  press: z.string(),
  url: z.string(),
  relation: z.enum(["supports", "refutes"]),
});

export const breakdownSchema = z.object({
  parts: z.array(
    z.object({
      text: z.string(),
      status: z.enum(PART_STATUSES),
      supportCount: z.number(),
      refuteCount: z.number(),
      sources: z.array(sourceSchema),
    }),
  ),
  signals: z.array(z.enum(SIGNAL_CODES)),
  articleCount: z.number(),
});

export type Breakdown = z.infer<typeof breakdownSchema>;

export type BreakdownArticle = { title: string; press: string; domain: string; url: string };

const MAX_SOURCES_PER_PART = 4;

export function getPartStatus(supportCount: number, refuteCount: number): PartStatus {
  if (supportCount > 0 && refuteCount > 0) return "mixed";
  if (refuteCount > 0) return "refuted";
  if (supportCount > 0) return "supported";
  return "unknown";
}

export function buildBreakdown(draft: BreakdownDraft, articles: BreakdownArticle[]): Breakdown {
  // AI가 없는 번호를 고르면 버린다. 번호는 1부터 센다.
  const pick = (indexes: number[]) =>
    [...new Set(indexes)].filter((index) => index >= 1 && index <= articles.length);

  return {
    parts: draft.parts.map((part) => {
      const refuteIndexes = pick(part.refutes);
      // 한 기사가 양쪽에 다 들어가면 어느 쪽인지 알 수 없으니 둘 다에서 뺀다.
      const supportIndexes = pick(part.supports).filter((index) => !refuteIndexes.includes(index));
      const refuting = refuteIndexes
        .filter((index) => !part.supports.includes(index))
        .map((index) => articles[index - 1]);
      const supporting = supportIndexes.map((index) => articles[index - 1]);

      const refuteCount = refuting.length > 0 ? countIndependentSources(refuting) : 0;
      const supportCount = supporting.length > 0 ? countIndependentSources(supporting) : 0;
      const sources = [
        ...refuting.map((article) => ({ ...article, relation: "refutes" as const })),
        ...supporting.map((article) => ({ ...article, relation: "supports" as const })),
      ]
        .slice(0, MAX_SOURCES_PER_PART)
        .map(({ title, press, url, relation }) => ({ title, press, url, relation }));

      return {
        text: part.text,
        status: getPartStatus(supportCount, refuteCount),
        supportCount,
        refuteCount,
        sources,
      };
    }),
    signals: [...new Set(draft.signals)],
    articleCount: articles.length,
  };
}

export const PART_STATUS_VIEW: Record<PartStatus, { label: string; color: string }> = {
  refuted: { label: "반대 기사", color: "bg-red-50 text-red-700" },
  supported: { label: "같은 내용 기사", color: "bg-blue-50 text-blue-700" },
  mixed: { label: "기사가 엇갈림", color: "bg-amber-50 text-amber-700" },
  unknown: { label: "아직 확인 안 됨", color: "bg-slate-100 text-slate-500" },
};

export function getPartLabel({
  status,
  supportCount,
  refuteCount,
}: Breakdown["parts"][number]): string {
  const { label } = PART_STATUS_VIEW[status];
  if (status === "refuted") return `${label} ${refuteCount}곳`;
  if (status === "supported") return `${label} ${supportCount}곳`;
  return label;
}
