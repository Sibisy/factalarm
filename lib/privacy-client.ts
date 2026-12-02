"use client";

import { z } from "zod";
import { maskPersonalInfo, type MaskResult } from "./privacy-mask";

const resultSchema = z.object({
  text: z.string(),
  findings: z.array(z.object({ kind: z.enum(["phone", "email", "handle", "student", "name"]), original: z.string() })),
});

// 소문 문장의 개인정보를 가린다. 서버(이름 찾기 포함)가 안 되면 이 폰에서 규칙으로만 가린다.
export async function maskClaimText(text: string): Promise<MaskResult> {
  try {
    const response = await fetch("/api/privacy/mask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    if (!response.ok) throw new Error(String(response.status));
    return resultSchema.parse(await response.json());
  } catch (error) {
    console.error("개인정보 가리기 서버 실패, 규칙으로만 가림", error);
    return maskPersonalInfo(text);
  }
}
