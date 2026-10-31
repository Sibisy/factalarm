import { describe, expect, it } from "vitest";
import { findUrl, isInstagramUrl, normalizeUrl } from "./url";

describe("normalizeUrl", () => {
  it.each([
    ["https://www.instagram.com/p/AbC_1-x/", "https://www.instagram.com/p/AbC_1-x/"],
    ["https://instagram.com/p/AbC123", "https://www.instagram.com/p/AbC123/"],
    ["https://m.instagram.com/reel/AbC123/", "https://www.instagram.com/reel/AbC123/"],
    ["http://www.instagram.com/tv/AbC123/", "https://www.instagram.com/tv/AbC123/"],
    ["https://www.instagram.com/p/AbC123/?igsh=xyz&utm=1", "https://www.instagram.com/p/AbC123/"],
    ["https://www.instagram.com/reel/AbC123/#top", "https://www.instagram.com/reel/AbC123/"],
  ])("%s", (input, expected) => {
    expect(normalizeUrl(input)).toBe(expected);
  });

  it.each([
    "https://www.instagram.com/someone/",
    "https://www.instagram.com/stories/someone/123/",
    "https://example.com/p/AbC123/?a=1",
    "https://notinstagram.com/p/AbC123/",
    "not a url",
  ])("알 수 없는 형식은 그대로 둔다: %s", (input) => {
    expect(normalizeUrl(input)).toBe(input);
  });
});

describe("findUrl", () => {
  it("링크만 있으면 그대로 찾는다", () => {
    expect(findUrl("https://www.instagram.com/p/AbC/")).toBe("https://www.instagram.com/p/AbC/");
  });

  it("글 속 링크를 찾는다", () => {
    expect(findUrl("이것 좀 봐 https://instagram.com/reel/AbC/?igsh=1 대박")).toBe(
      "https://instagram.com/reel/AbC/?igsh=1",
    );
  });

  it("링크 끝에 붙은 문장부호를 뺀다", () => {
    expect(findUrl("(https://example.com/a).")).toBe("https://example.com/a");
  });

  it("https가 없는 인스타 링크에 붙여 준다", () => {
    expect(findUrl("instagram.com/p/AbC/")).toBe("https://instagram.com/p/AbC/");
  });

  it("링크가 없으면 null", () => {
    expect(findUrl("링크 없음")).toBeNull();
  });
});

describe("isInstagramUrl", () => {
  it("인스타 주소만 true", () => {
    expect(isInstagramUrl("https://m.instagram.com/p/a/")).toBe(true);
    expect(isInstagramUrl("https://instagram.com.evil.example/p/a/")).toBe(false);
    expect(isInstagramUrl("없는 주소")).toBe(false);
  });
});
