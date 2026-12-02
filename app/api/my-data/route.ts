import { NextResponse } from "next/server";
import { z } from "zod";
import { deleteMyAccount, exportMyData } from "@/lib/my-data-server";
import { getCurrentProfileId, TitleError } from "@/lib/titles/server";
import { respondJson } from "../titles/respond";

// 내 데이터 내려받기 (JSON 파일)
export async function GET() {
  try {
    const data = await exportMyData(await getCurrentProfileId());
    return new NextResponse(JSON.stringify(data, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="factalarm-my-data.json"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    if (error instanceof TitleError) return NextResponse.json({ error: error.code }, { status: 401 });
    console.error("내 데이터 내려받기 실패", error);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}

const deleteSchema = z.object({ confirm: z.literal("탈퇴") });

// 탈퇴 (확인 글자 "탈퇴"를 받아야 한다)
export async function DELETE(request: Request) {
  return respondJson(async () => {
    const parsed = deleteSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw new TitleError("bad_request");
    await deleteMyAccount(await getCurrentProfileId());
    return { ok: true };
  });
}
