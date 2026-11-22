import { describe, expect, it } from "vitest";
import { cleanNaverText, toNewsArticle } from "./naver-parse";

const item = {
  title: "<b>정부</b> &quot;특이 동향 없다&quot;",
  originallink: "https://www.news.example.com/article/1",
  link: "https://n.news.naver.com/article/1",
  description: "관계자가 A&amp;B를 설명했다",
  pubDate: "Mon, 26 Oct 2026 09:30:00 +0900",
};

describe("cleanNaverText", () => {
  it("태그와 특수문자 코드를 없앤다", () => {
    expect(cleanNaverText("<b>속보</b> A&amp;B &lt;확인&gt;")).toBe("속보 A&B <확인>");
  });
});

describe("toNewsArticle", () => {
  it("원문 링크와 언론사 도메인을 쓴다", () => {
    expect(toNewsArticle(item)).toEqual({
      url: "https://www.news.example.com/article/1",
      title: '정부 "특이 동향 없다"',
      description: "관계자가 A&B를 설명했다",
      press: "news.example.com",
      domain: "news.example.com",
      publishedAt: "2026-10-26T00:30:00.000Z",
    });
  });

  it("원문 링크가 없으면 네이버 링크를 쓴다", () => {
    expect(toNewsArticle({ ...item, originallink: "" })?.domain).toBe("n.news.naver.com");
  });

  it("주소가 잘못되면 뺀다", () => {
    expect(toNewsArticle({ ...item, originallink: "", link: "" })).toBeNull();
  });

  it("날짜가 잘못되면 뺀다", () => {
    expect(toNewsArticle({ ...item, pubDate: "모름" })).toBeNull();
  });
});
