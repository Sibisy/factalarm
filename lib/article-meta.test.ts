import { describe, expect, it } from "vitest";
import { parseArticleMeta } from "./article-meta";

describe("parseArticleMeta", () => {
  it("og 태그를 우선한다", () => {
    const html = `<title>사이트 제목</title>
      <meta property="og:title" content="기사 제목">
      <meta property="og:description" content="짧은 설명">`;
    expect(parseArticleMeta(html)).toEqual({ title: "기사 제목", description: "짧은 설명" });
  });

  it("속성 순서가 달라도 찾는다", () => {
    expect(parseArticleMeta(`<meta content='제목' property='og:title'>`)?.title).toBe("제목");
  });

  it("og 태그가 없으면 title을 쓴다", () => {
    const html = `<TITLE>제목만</TITLE><meta name="description" content="설명">`;
    expect(parseArticleMeta(html)).toEqual({ title: "제목만", description: "설명" });
  });

  it("특수문자를 풀어 준다", () => {
    expect(parseArticleMeta("<title>A &amp; B &quot;C&quot;</title>")?.title).toBe('A & B "C"');
  });

  it("설명은 짧게 자른다", () => {
    const html = `<title>제목</title><meta name="description" content="${"가".repeat(500)}">`;
    expect(parseArticleMeta(html)?.description).toHaveLength(200);
  });

  it("제목이 없으면 null", () => {
    expect(parseArticleMeta("<html><body>본문</body></html>")).toBeNull();
    expect(parseArticleMeta("<title>   </title>")).toBeNull();
  });
});
