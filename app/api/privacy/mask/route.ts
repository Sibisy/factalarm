import { NextResponse } from "next/server";
import { z } from "zod";
import { findPrivateNames } from "@/lib/ai";
import { maskPersonalInfo } from "@/lib/privacy-mask";

const bodySchema = z.object({ text: z.string().min(1).max(300) });
const NAME_TIMEOUT_MS = 6000;

// 소문 문장에서 개인정보를 가린 결과를 돌려준다. 이름 찾기(AI)가 늦거나 실패하면 이름은 건너뛴다.
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const { text } = parsed.data;

  const names = await Promise.race([
    findPrivateNames(text).catch((error) => {
      console.error("이름 찾기 실패", error);
      return [] as string[];
    }),
    new Promise<string[]>((resolve) => setTimeout(() => resolve([]), NAME_TIMEOUT_MS)),
  ]);

  return NextResponse.json(maskPersonalInfo(text, names));
}
