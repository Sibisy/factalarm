import { describe, expect, it } from "vitest";
import { decodeBase64Url, isSameServerKey } from "./push-key";

describe("decodeBase64Url", () => {
  it("base64url 글자(-, _)와 빠진 = 를 처리한다", () => {
    expect(Array.from(decodeBase64Url("-_8"))).toEqual([0xfb, 0xff]);
  });
});

describe("isSameServerKey", () => {
  const key = new Uint8Array([1, 2, 3]);

  it("같은 키면 true", () => {
    expect(isSameServerKey(new Uint8Array([1, 2, 3]).buffer, key)).toBe(true);
  });

  it("바이트가 하나라도 다르면 false", () => {
    expect(isSameServerKey(new Uint8Array([1, 2, 4]).buffer, key)).toBe(false);
  });

  it("길이가 다르면 false", () => {
    expect(isSameServerKey(new Uint8Array([1, 2]).buffer, key)).toBe(false);
  });

  it("기기가 키를 알려주지 않으면 false", () => {
    expect(isSameServerKey(null, key)).toBe(false);
  });
});
