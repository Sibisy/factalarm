import { NextResponse } from "next/server";
import { toCsv } from "@/lib/admin-stats";
import { listClaims, logAdminAction, requireAdmin } from "@/lib/admin-server";
import { CATEGORIES } from "@/lib/categories";
import { getStageText } from "@/lib/stage-labels";

const CATEGORY_LABELS: Record<string, string> = Object.fromEntries(
  CATEGORIES.map(({ value, label }) => [value, label]),
);

// 소문 목록을 엑셀용 CSV로 내려받는다. 개인정보(누가 등록했는지)는 넣지 않는다.
export async function GET() {
  const user = await requireAdmin();
  if (user instanceof NextResponse) return user;

  const claims = await listClaims("");
  const csv = toCsv(
    ["소문", "단계", "분야", "등록일", "궁금해요", "이의 제기", "숨김", "테스트"],
    claims.map((claim) => [
      claim.text,
      getStageText(claim.stage),
      CATEGORY_LABELS[claim.category] ?? claim.category,
      claim.created_at.slice(0, 10),
      claim.followers,
      claim.disputes,
      claim.hidden ? "예" : "",
      claim.is_test ? "예" : "",
    ]),
  );
  await logAdminAction(user, "export_claims", null, { rows: claims.length });

  const date = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="factalarm-claims-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
