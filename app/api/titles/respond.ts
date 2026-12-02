import { NextResponse } from "next/server";
import { TitleError } from "@/lib/titles/server";

const STATUS: Record<TitleError["code"], number> = { unauthorized: 401, not_owned: 403, bad_request: 400 };

// 칭호 요청 처리: 정해진 오류는 코드로, 나머지는 500으로 돌려준다.
export async function respondJson<T>(run: () => Promise<T>): Promise<NextResponse> {
  try {
    return NextResponse.json(await run());
  } catch (error) {
    if (error instanceof TitleError) return NextResponse.json({ error: error.code }, { status: STATUS[error.code] });
    console.error("칭호 처리 실패", error);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
