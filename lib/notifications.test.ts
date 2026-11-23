import { describe, expect, it } from "vitest";
import { getCheckNotification } from "./notifications";

describe("getCheckNotification", () => {
  it("변화가 없으면 알림이 없다", () => {
    expect(getCheckNotification("CHECKING", "CHECKING", false)).toBeNull();
  });

  it("단계가 바뀌면 새 단계를 알린다", () => {
    expect(getCheckNotification("CHECKING", "REFUTED_MULTI", false)).toBe(
      "등록한 소문에 새 소식이 있어요. 지금은 여러 언론이 반박",
    );
  });

  it("정정보도를 알린다", () => {
    expect(getCheckNotification("REFUTED_MULTI", "REFUTED_MULTI", true)).toBe(
      "등록한 소문에 정정보도가 나왔어요.",
    );
  });

  it.each([
    ["REFUTED_MULTI", "SUPPORTED_SINGLE"],
    ["OFFICIAL_REFUTED", "MIXED"],
    ["SUPPORTED_MULTI", "REFUTED_SINGLE"],
  ] as const)("%s에서 %s로 뒤집히면 다시 확인을 권한다", (from, to) => {
    expect(getCheckNotification(from, to, false)).toBe(
      "전이랑 반대되는 기사가 나왔어요. 한번 다시 봐 주세요.",
    );
  });

  it("같은 방향으로 강해지면 뒤집힘이 아니다", () => {
    expect(getCheckNotification("REFUTED_SINGLE", "REFUTED_MULTI", false)).toContain("새 소식");
  });

  it("뒤집힘은 정정보도보다 우선한다", () => {
    expect(getCheckNotification("REFUTED_MULTI", "SUPPORTED_MULTI", true)).toContain("반대되는");
  });

  it("알림 문구에 따옴표와 이모지가 없다", () => {
    const message = getCheckNotification("CHECKING", "RELATED_ONLY", false) ?? "";
    expect(message).not.toMatch(/["'‘’“”]|\p{Extended_Pictographic}/u);
  });
});
