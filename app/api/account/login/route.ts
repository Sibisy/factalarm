import { NextResponse } from "next/server";
import { credentialsSchema } from "@/lib/account-rules";
import { logIn } from "@/lib/account-server";
import { respond } from "../respond";

export async function POST(request: Request) {
  const parsed = credentialsSchema.safeParse(await request.json().catch(() => null));
  // 형식이 틀린 아이디도 "아이디나 비밀번호가 달라요"로 똑같이 답한다.
  if (!parsed.success) return NextResponse.json({ error: "wrong_credentials" }, { status: 401 });
  return respond(() => logIn(parsed.data.username, parsed.data.password));
}
