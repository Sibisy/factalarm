import { z } from "zod";
import { logOut } from "@/lib/account-server";
import { respond } from "../respond";

const bodySchema = z.object({ pushEndpoint: z.string().url().max(1000).nullable() });

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  return respond(() => logOut(parsed.success ? parsed.data.pushEndpoint : null));
}
