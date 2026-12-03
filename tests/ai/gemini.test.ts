import { z } from "zod";
import { modelPlanSchema } from "@/lib/ai/schema";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { GeminiProvider, mapGeminiError, simplifySchema } from "@/lib/ai/gemini";
import { selectProvider } from "@/lib/ai/provider";
import { aiConfig } from "@/lib/ai/config";
import { ProviderError } from "@/lib/ai/types";

const req = { system: "s", prompt: "p", maxOutputTokens: 100, timeoutMs: 1000 };
describe("GeminiProvider (fake client, no network)", () => {
  it("requests JSON output and returns text, model and usage", async () => {
    const gen = vi
      .fn()
      .mockResolvedValue({ text: '{"a":1}', modelVersion: "m-1", usageMetadata: { promptTokenCount: 5, candidatesTokenCount: 7 } });
    const r = await new GeminiProvider("m", { models: { generateContent: gen } }).generate(req);
    expect(r).toMatchObject({ raw: '{"a":1}', model: "m-1", usage: { inputTokens: 5, outputTokens: 7 } });
    expect(gen.mock.calls[0][0].config.responseMimeType).toBe("application/json");
    expect(gen.mock.calls[0][0].config.responseJsonSchema).toBeTruthy();
  });
  it.each([
    [429, "rate_limit"],
    [401, "invalid_credentials"],
    [403, "invalid_credentials"],
    [404, "unsupported_model"],
    [500, "provider_error"],
  ])("maps HTTP %i to %s without leaking the message", async (status, code) => {
    const gen = vi.fn().mockRejectedValue(Object.assign(new Error("key AIza-secret"), { status }));
    const e = await new GeminiProvider("m", { models: { generateContent: gen } }).generate(req).catch((x) => x);
    expect(e).toBeInstanceOf(ProviderError);
    expect(e.code).toBe(code);
    expect(e.message).not.toMatch(/secret/);
  });
  it("empty text is invalid_output; abort is timeout; other errors are network", async () => {
    const mk = (g: () => Promise<unknown>) => new GeminiProvider("m", { models: { generateContent: g as never } });
    expect(
      (
        await mk(async () => ({}))
          .generate(req)
          .catch((x) => x)
      ).code,
    ).toBe("invalid_output");
    expect(mapGeminiError(Object.assign(new Error("x"), { name: "AbortError" })).code).toBe("timeout");
    expect(mapGeminiError(new Error("ECONNRESET")).code).toBe("network");
  });
  it("selectProvider uses Gemini only with key and model", () => {
    const c = (env: Record<string, string>) => aiConfig(env as NodeJS.ProcessEnv);
    expect(selectProvider(c({ AI_PROVIDER: "gemini" })).reason).toBe("no_key");
    expect(selectProvider(c({ AI_PROVIDER: "gemini", GEMINI_API_KEY: "test-key-0123456789" })).reason).toBe("unsupported_model");
    expect(
      selectProvider(c({ AI_PROVIDER: "gemini", GEMINI_API_KEY: "test-key-0123456789", GEMINI_MODEL: "test-model" })).provider?.name,
    ).toBe("gemini");
  });
  it("simplifySchema drops size/format limits but keeps structure and required keys", () => {
    const out = JSON.stringify(simplifySchema(z.toJSONSchema(modelPlanSchema)));
    expect(out).not.toMatch(/maxLength|maxItems|minItems|additionalProperties/);
    expect(out).toMatch(/situationSummary/);
    expect(out).toMatch(/required/);
  });
});
