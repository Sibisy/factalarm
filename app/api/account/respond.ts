import { NextResponse } from "next/server";
import { AccountError } from "@/lib/account-server";

const STATUS: Record<AccountError["code"], number> = {
  unauthorized: 401,
  wrong_credentials: 401,
  username_taken: 409,
  already_has_account: 409,
  not_logged_in: 409,
};

// 계정 요청을 처리하고, 정해진 오류는 화면이 알아볼 수 있는 코드로 돌려준다.
export async function respond(run: () => Promise<void>): Promise<NextResponse> {
  try {
    await run();
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof AccountError) {
      return NextResponse.json({ error: error.code }, { status: STATUS[error.code] });
    }
    console.error("계정 처리 실패", error);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
