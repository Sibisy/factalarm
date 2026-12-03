import { describe, expect, it } from "vitest";
import { breakdownDraftSchema, buildBreakdown, getPartLabel, getPartStatus } from "./breakdown";

const TITLES = ["사망설 부인한 정부 발표", "현장 사진 분석 결과 공개", "병원 입원 소식 전한 관계자"];

const article = (n: number, press = `press${n}`) => ({
  title: TITLES[n - 1],
  press,
  domain: `${press}.com`,
  url: `https://${press}.com/${n}`,
});

describe("getPartStatus", () => {
  it("기사 수로 꼬리표를 정한다", () => {
    expect(getPartStatus(0, 0)).toBe("unknown");
    expect(getPartStatus(2, 0)).toBe("supported");
    expect(getPartStatus(0, 1)).toBe("refuted");
    expect(getPartStatus(1, 1)).toBe("mixed");
  });
});

describe("buildBreakdown", () => {
  const articles = [article(1), article(2), article(3)];

  it("주장마다 반대·같은 내용 출처를 센다", () => {
    const result = buildBreakdown(
      {
        parts: [
          { text: "A가 사망했다", supports: [], refutes: [1, 2] },
          { text: "B 병원에 입원했다", supports: [3], refutes: [] },
          { text: "정부가 숨기고 있다", supports: [], refutes: [] },
        ],
        signals: ["no_source"],
      },
      articles,
    );
    expect(result.parts.map(({ status }) => status)).toEqual(["refuted", "supported", "unknown"]);
    expect(result.parts[0].refuteCount).toBe(2);
    expect(result.parts[0].sources.map(({ url }) => url)).toEqual([articles[0].url, articles[1].url]);
    expect(result.articleCount).toBe(3);
  });

  it("없는 기사 번호와 중복 번호는 버린다", () => {
    const result = buildBreakdown(
      { parts: [{ text: "A", supports: [0, 9, 1, 1], refutes: [] }], signals: [] },
      articles,
    );
    expect(result.parts[0].supportCount).toBe(1);
    expect(result.parts[0].sources).toHaveLength(1);
  });

  it("한 기사가 양쪽에 다 있으면 세지 않는다", () => {
    const result = buildBreakdown(
      { parts: [{ text: "A", supports: [1], refutes: [1] }], signals: [] },
      articles,
    );
    expect(result.parts[0].status).toBe("unknown");
  });

  it("받아쓰기 기사는 한 곳으로 센다", () => {
    const copied = [
      { ...article(1, "a"), title: "김정은 공개 활동 재개 사망설 일축" },
      { ...article(2, "b"), title: "[속보] 김정은 공개 활동 재개 사망설 일축" },
    ];
    const result = buildBreakdown(
      { parts: [{ text: "A", supports: [], refutes: [1, 2] }], signals: [] },
      copied,
    );
    expect(result.parts[0].refuteCount).toBe(1);
  });
});

describe("breakdownDraftSchema", () => {
  it("주장 문장에 단정 표현이 있으면 받지 않는다", () => {
    const draft = { parts: [{ text: "가짜 소문이다", supports: [], refutes: [] }], signals: [] };
    expect(breakdownDraftSchema.safeParse(draft).success).toBe(false);
  });
});

describe("getPartLabel", () => {
  it("곳 수를 붙인다", () => {
    const part = { text: "A", sources: [], supportCount: 0, refuteCount: 3 };
    expect(getPartLabel({ ...part, status: "refuted" })).toBe("반대 기사 3곳");
    expect(getPartLabel({ ...part, status: "unknown" })).toBe("아직 확인 안 됨");
  });
});
