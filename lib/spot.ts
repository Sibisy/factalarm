import { z } from "zod";

// 틀린 그림 찾기: "돌던 소문"과 "기사로 확인한 내용"을 항목별로 나란히 놓고 다른 곳을 찾는다.
// 설계는 docs/SPOT.md. AI가 만든 표는 buildSpot이 검사해서, 기사 번호가 없는 "다른 곳"은 버린다.

const noVerdict = (text: string) => !/거짓|가짜/.test(text);

// 저장된 모양 (claims.correction.spot)
export const spotRowSchema = z.object({
  label: z.string().min(1).max(8),
  rumor: z.string().min(1).max(40),
  actual: z.string().min(1).max(40),
  differs: z.boolean(),
  why: z.string().max(60),
  // 근거 언론사 이름 (다른 곳일 때만)
  sources: z.array(z.string()),
});

export const spotSchema = z.object({ rows: z.array(spotRowSchema).min(2).max(5) });

export type SpotRow = z.infer<typeof spotRowSchema>;
export type Spot = z.infer<typeof spotSchema>;

// AI가 내는 모양. sources는 <reports>의 번호(1부터)
const spotDraftSchema = z.object({
  rows: z
    .array(
      z.object({
        label: z.string(),
        rumor: z.string(),
        actual: z.string(),
        differs: z.boolean(),
        why: z.string().default(""),
        sources: z.array(z.number().int()).default([]),
      }),
    )
    .max(8),
});

export const MAX_SPOT_ROWS = 5;
export const MAX_DIFFS = 3;

// AI 초안 → 화면에 쓸 표. 쓸 수 없으면 null (그러면 틀린 그림 찾기 버튼이 안 보인다).
export function buildSpot(draft: unknown, reportPress: string[]): Spot | null {
  const parsed = spotDraftSchema.safeParse(draft);
  if (!parsed.success) return null;

  const rows: SpotRow[] = [];
  let diffs = 0;
  for (const row of parsed.data.rows) {
    const label = row.label.trim();
    const rumor = row.rumor.trim();
    const actual = row.actual.trim();
    const why = row.why.trim();
    if (!label || !rumor || label.length > 8 || rumor.length > 40) continue;
    if (![label, rumor, actual, why].every(noVerdict)) continue;

    if (!row.differs || actual === rumor) {
      // 같은 곳: 기사 쪽도 소문과 똑같이 둔다 (헷갈리게 하는 줄)
      rows.push({ label, rumor, actual: rumor, differs: false, why: "", sources: [] });
      continue;
    }
    // 다른 곳: 기사 번호가 맞아야 하고, 이유가 있어야 한다. 기사에 없는 내용을 지어내지 못하게 한다.
    const sources = [
      ...new Set(
        row.sources.filter((n) => n >= 1 && n <= reportPress.length).map((n) => reportPress[n - 1]),
      ),
    ];
    if (!actual || actual.length > 40 || !why || why.length > 60 || sources.length === 0) continue;
    if (diffs >= MAX_DIFFS) continue;
    rows.push({ label, rumor, actual, differs: true, why, sources });
    diffs += 1;
  }

  const kept = rows.slice(0, MAX_SPOT_ROWS);
  const keptDiffs = kept.filter((row) => row.differs).length;
  if (keptDiffs === 0 || kept.length < 2) return null;
  return { rows: kept };
}

export function diffIndexes(spot: Spot): number[] {
  return spot.rows.flatMap((row, index) => (row.differs ? [index] : []));
}

// 찾은 순서대로 ①②③ 번호를 붙인다. 다 찾았는지도 같이 본다.
export function spotProgress(spot: Spot, found: number[]): { numbers: Map<number, number>; done: boolean } {
  const diffs = new Set(diffIndexes(spot));
  const numbers = new Map<number, number>();
  for (const index of found) {
    if (diffs.has(index) && !numbers.has(index)) numbers.set(index, numbers.size + 1);
  }
  return { numbers, done: numbers.size === diffs.size };
}

export const CIRCLED = ["①", "②", "③", "④", "⑤"];
