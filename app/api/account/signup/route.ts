import { NextResponse } from "next/server";
import { signupSchema } from "@/lib/account-rules";
import { isSignupPaused } from "@/lib/admin-controls";
import { signUp } from "@/lib/account-server";
import { respond } from "../respond";

export async function POST(request: Request) {
  const parsed = signupSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  // 관리자 긴급 스위치로 회원가입을 멈췄으면 막는다
  if (await isSignupPaused()) return NextResponse.json({ error: "signup_paused" }, { status: 403 });
  return respond(() => signUp(parsed.data.username, parsed.data.password));
}
