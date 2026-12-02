import { z } from "zod";
import { AccountError, verifyOwnPassword } from "@/lib/account-server";
import { respond } from "../respond";

const bodySchema = z.object({ password: z.string().min(1).max(100) });

// 앱 잠금을 비밀번호로 풀 때 확인만 한다
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  return respond(async () => {
    if (!parsed.success) throw new AccountError("wrong_credentials");
    await verifyOwnPassword(parsed.data.password);
  });
}
