import { ImageResponse } from "next/og";
import { loadFonts, loadLogo } from "@/lib/og-assets";
import { getSchoolByCode } from "@/lib/school-server";

// 학교 초대 링크의 카톡 미리보기 카드 (1200 × 630)
export async function GET(_: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const school = await getSchoolByCode(code).catch(() => null);
  if (!school) return new Response("Not found", { status: 404 });
  const logo = await loadLogo();

  return new ImageResponse(
    (
      <div
        style={{
          width: 1200,
          height: 630,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 80px",
          background: "linear-gradient(135deg, #0b1220 0%, #10235c 60%, #1d4ed8 100%)",
          color: "#ffffff",
          fontFamily: "Pretendard",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} width={64} height={64} style={{ borderRadius: 16 }} alt="" />
          <span style={{ fontSize: 40, fontWeight: 700 }}>팩트알림</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ fontSize: 34, fontWeight: 500, color: "#93c5fd" }}>친구가 초대했어요</span>
          <span style={{ marginTop: 12, fontSize: 72, fontWeight: 700, letterSpacing: -2 }}>
            {school.name} 팩트알림
          </span>
          <span style={{ marginTop: 8, fontSize: 36, fontWeight: 500, color: "#cbd5e1" }}>
            우리 학교에서 도는 소문, 진짜인지 같이 확인해요
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <span style={{ fontSize: 30, fontWeight: 500, color: "#cbd5e1" }}>학교 코드</span>
          <span
            style={{
              fontSize: 48,
              fontWeight: 700,
              letterSpacing: 12,
              padding: "6px 24px",
              borderRadius: 16,
              background: "rgba(255,255,255,0.14)",
            }}
          >
            {school.code}
          </span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: await loadFonts(),
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=3600" },
    },
  );
}
