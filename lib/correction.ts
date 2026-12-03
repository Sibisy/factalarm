import { z } from "zod";
import { spotSchema } from "./spot";

export const SIGNAL_LABELS = {
  no_source: "출처 없음",
  sensational: "자극적·단정적 표현",
  anonymous_tip: "익명 제보",
  recycled_media: "오래된 사진·영상 재사용",
  promotion: "광고·홍보 목적",
  hearsay: "확인 안 된 카더라",
} as const;

export type SignalCode = keyof typeof SIGNAL_LABELS;

export const SIGNAL_CODES = Object.keys(SIGNAL_LABELS) as [SignalCode, ...SignalCode[]];

export const correctionSchema = z.object({
  explanation: z
    .string()
    .min(1)
    .refine((text) => !/거짓|가짜/.test(text), "단정 표현 금지"),
  signals: z.array(z.enum(SIGNAL_CODES)).min(1).max(3),
  // 틀린 그림 찾기 표 (없으면 버튼이 안 보인다). lib/spot.ts
  spot: spotSchema.optional(),
});

export type Correction = z.infer<typeof correctionSchema>;
