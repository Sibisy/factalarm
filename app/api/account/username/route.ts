import { NextResponse } from "next/server";
import { z } from "zod";
import { getUsernameProblem, normalizeUsername } from "@/lib/account-rules";
import { isUsernameTaken } from "@/lib/account-server";

// 가입 화면에서 아이디를 입력할 때 쓸 수 있는지 바로 알려준다.
// 아이디가 주소(로그)에 남지 않게 GET 대신 POST 본문으로 받는다.
export async function POST(request: Request) {
  const parsed = z.object({ name: z.string().max(40) }).safeParse(await request.json().catch(() => null));
  const name = normalizeUsername(parsed.success ? parsed.data.name : "");
  if (getUsernameProblem(name)) return NextResponse.json({ available: false });

  try {
    return NextResponse.json({ available: !(await isUsernameTaken(name)) });
  } catch (error) {
    console.error("아이디 확인 실패", error);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
