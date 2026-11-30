import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { EvidenceCounts } from "@/lib/evidence-view";
import { loadCardData, type CardData } from "@/lib/share-card-data";
import { getStageText, type Stage } from "@/lib/stage-labels";

// 공유용 요약 카드 (1080 × 1080). 카톡 링크 미리보기와 "카드 저장"에 쓴다.
const SIZE = 1080;
const FONT_BASE = "https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/public/static";

const INK = "#191f28";
const SUB = "#4e5968";
const MUTE = "#8b95a1";
const LINE = "#e5e8eb";

const STAGE_COLORS: Record<Stage, { bg: string; fg: string }> = {
  CHECKING: { bg: "#f2f4f6", fg: "#4e5968" },
  RELATED_ONLY: { bg: "#e5e8eb", fg: "#333d4b" },
  REFUTED_SINGLE: { bg: "#fff3d6", fg: "#8a5a00" },
  REFUTED_MULTI: { bg: "#ffe5e7", fg: "#c4202f" },
  SUPPORTED_SINGLE: { bg: "#e8f3ff", fg: "#1b64da" },
  SUPPORTED_MULTI: { bg: "#e8f3ff", fg: "#1b64da" },
  MIXED: { bg: "#ffedd5", fg: "#c2410c" },
  OFFICIAL_REFUTED: { bg: "#dcfce7", fg: "#15803d" },
  OFFICIAL_CONFIRMED: { bg: "#dcfce7", fg: "#15803d" },
};

const BAR: { key: keyof EvidenceCounts; label: string; color: string }[] = [
  { key: "refutes", label: "반박", color: "#f04452" },
  { key: "supports", label: "지지", color: "#3182f6" },
  { key: "pending", label: "판단 보류", color: "#b0b8c1" },
];

let fonts: Promise<{ name: string; data: ArrayBuffer; weight: 500 | 700 }[]> | null = null;

function loadFonts() {
  fonts ??= Promise.all(
    [
      { file: "Pretendard-Medium.otf", weight: 500 as const },
      { file: "Pretendard-Bold.otf", weight: 700 as const },
    ].map(async ({ file, weight }) => {
      const response = await fetch(`${FONT_BASE}/${file}`);
      if (!response.ok) throw new Error(`글꼴 불러오기 실패: ${response.status}`);
      return { name: "Pretendard", data: await response.arrayBuffer(), weight };
    }),
  ).catch((error) => {
    fonts = null;
    throw error;
  });
  return fonts;
}

let logo: Promise<string> | null = null;

// 로고는 파일에서 읽어 이미지 안에 바로 넣는다 (자기 주소로 다시 요청하지 않게).
function loadLogo() {
  logo ??= readFile(join(process.cwd(), "public/icons/icon-192.png")).then(
    (data) => `data:image/png;base64,${data.toString("base64")}`,
  );
  return logo;
}

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const card = await loadCardData(id);
  if (!card) return new Response("Not found", { status: 404 });

  return new ImageResponse(<Card card={card} logo={await loadLogo()} />, {
    width: SIZE,
    height: SIZE,
    fonts: await loadFonts(),
    headers: { "Cache-Control": "public, max-age=300, s-maxage=300" },
  });
}

function Card({ card, logo }: { card: CardData; logo: string }) {
  const { text, stage, summary, counts, trackingDay, isSample } = card;
  const stageColor = STAGE_COLORS[stage];
  const total = counts.refutes + counts.supports + counts.pending;

  return (
    <div
      style={{
        width: SIZE,
        height: SIZE,
        display: "flex",
        flexDirection: "column",
        background: "#ffffff",
        padding: "72px 80px",
        fontFamily: "Pretendard",
        color: INK,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} width={64} height={64} style={{ borderRadius: 16 }} alt="" />
          <span style={{ fontSize: 40, fontWeight: 700 }}>팩트알림</span>
        </div>
        <span style={{ fontSize: 30, fontWeight: 500, color: MUTE }}>
          {isSample ? "예시 · 가상의 자료" : `${trackingDay}일째 따라가는 중`}
        </span>
      </div>

      <div style={{ display: "flex", marginTop: 64 }}>
        <span
          style={{
            fontSize: 34,
            fontWeight: 700,
            padding: "10px 22px",
            borderRadius: 14,
            background: stageColor.bg,
            color: stageColor.fg,
          }}
        >
          {getStageText(stage)}
        </span>
      </div>

      <span style={{ marginTop: 36, fontSize: 30, fontWeight: 500, color: MUTE }}>인스타에서 본 소문</span>
      <span style={{ marginTop: 12, fontSize: 58, fontWeight: 700, lineHeight: 1.3, letterSpacing: -1.5, wordBreak: "keep-all" }}>
        {text}
      </span>

      <div style={{ marginTop: 48, height: 2, background: LINE, display: "flex" }} />

      <span style={{ marginTop: 44, fontSize: 30, fontWeight: 700, color: "#3182f6" }}>{summary.heading}</span>
      {summary.kind === "parts" ? (
        <div style={{ display: "flex", flexDirection: "column", marginTop: 18, gap: 16 }}>
          {summary.parts.map((part, index) => (
            <div
              key={`${index}-${part.text}`}
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 24 }}
            >
              <span style={{ fontSize: 36, fontWeight: 500, color: INK }}>{part.text}</span>
              <span style={{ fontSize: 28, fontWeight: 700, color: SUB, flexShrink: 0 }}>{part.label}</span>
            </div>
          ))}
        </div>
      ) : (
        <span style={{ marginTop: 16, fontSize: 38, fontWeight: 500, lineHeight: 1.5, color: SUB, wordBreak: "keep-all" }}>
          {summary.text}
        </span>
      )}

      <div style={{ flex: 1, display: "flex" }} />

      {total > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", height: 20, borderRadius: 10, overflow: "hidden", gap: 4 }}>
            {BAR.filter(({ key }) => counts[key] > 0).map(({ key, color }) => (
              <div key={key} style={{ display: "flex", flexGrow: counts[key], background: color }} />
            ))}
          </div>
          <div style={{ display: "flex", gap: 32 }}>
            {BAR.map(({ key, label, color }) => (
              <div key={key} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 16, height: 16, borderRadius: 8, background: color, display: "flex" }} />
                <span style={{ fontSize: 28, fontWeight: 500, color: SUB }}>
                  {label} {counts[key]}곳
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <span style={{ marginTop: 28, fontSize: 24, fontWeight: 500, color: MUTE }}>
        factalarm.vercel.app · 같은 내용을 옮겨 쓴 기사는 한 곳으로 셌어요
      </span>
    </div>
  );
}
