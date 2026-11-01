import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { extractKeywords } from "./ai";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("AI 연결", () => {
  it("OpenAI 키가 있으면 OpenAI로 요청하고 검색어를 읽는다", async () => {
    vi.stubEnv("OPENAI_API_KEY", "test-key");
    vi.stubEnv("OPENAI_MODEL", "gpt-4o-mini");
    const mockFetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ keywords: ["검색", "단어"], subject: "검색", claim_type: "other" }) } }] })));
    vi.stubGlobal("fetch", mockFetch);
    await expect(extractKeywords("검증할 문장")).resolves.toEqual(["검색", "단어"]);
    const [url, options] = mockFetch.mock.calls[0];
    expect(url).toBe("https://api.openai.com/v1/chat/completions");
    expect(options.headers.Authorization).toBe("Bearer test-key");
    expect(JSON.parse(options.body).model).toBe("gpt-4o-mini");
  });

  it("OpenAI 키가 없으면 기존 OpenRouter 설정을 사용한다", async () => {
    vi.stubEnv("OPENAI_API_KEY", "");
    vi.stubEnv("OPENROUTER_API_KEY", "router-key");
    vi.stubEnv("CLAUDE_MODEL", "test-model");
    const mockFetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ choices: [{ message: { content: '{"keywords":["단어"],"subject":"대상","claim_type":"other"}' } }] })));
    vi.stubGlobal("fetch", mockFetch);
    await extractKeywords("검증할 문장");
    expect(mockFetch.mock.calls[0][0]).toBe("https://openrouter.ai/api/v1/chat/completions");
    expect(JSON.parse(mockFetch.mock.calls[0][1].body).model).toBe("test-model");
  });
});
