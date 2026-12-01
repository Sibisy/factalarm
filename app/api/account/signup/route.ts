import { NextResponse } from "next/server";
import { signupSchema } from "@/lib/account-rules";
import { signUp } from "@/lib/account-server";
import { respond } from "../respond";

export async function POST(request: Request) {
  const parsed = signupSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  return respond(() => signUp(parsed.data.username, parsed.data.password));
}
