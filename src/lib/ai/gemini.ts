import "server-only";
import { ApiError, GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { modelPlanSchema } from "./schema";
import { ProviderError } from "./types";
import type { AIProvider, ProviderRequest, ProviderResult } from "./types";

// Gemini rejects schemas with many size/length constraints ("too many states"). Send structure only; the strict zod schema still
// validates every response server-side (validatePlan), so dropping these limits here weakens nothing.
const DROP = new Set([
  "minLength",
  "maxLength",
  "minItems",
  "maxItems",
  "minimum",
  "maximum",
  "pattern",
  "format",
  "additionalProperties",
  "$schema",
]);
export function simplifySchema(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(simplifySchema);
  if (node && typeof node === "object")
    return Object.fromEntries(
      Object.entries(node)
        .filter(([k]) => !DROP.has(k))
        .map(([k, v]) => [k, simplifySchema(v)]),
    );
  return node;
}

/** Minimal surface of the SDK we use (lets tests inject a fake; no network in tests). */
export interface GeminiClient {
  models: {
    generateContent(
      p: Record<string, unknown>,
    ): Promise<{ text?: string; modelVersion?: string; usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number } }>;
  };
}

export function mapGeminiError(e: unknown): ProviderError {
  if (e instanceof ProviderError) return e;
  if (e instanceof ApiError || (typeof e === "object" && e !== null && typeof (e as { status?: unknown }).status === "number")) {
    const s = (e as { status: number }).status;
    if (s === 429) return new ProviderError("rate_limit");
    if (s === 401 || s === 403) return new ProviderError("invalid_credentials");
    if (s === 404) return new ProviderError("unsupported_model");
    if (s === 400) return new ProviderError("invalid_output");
    return new ProviderError("provider_error");
  }
  if (e instanceof Error && e.name === "AbortError") return new ProviderError("timeout");
  return new ProviderError("network");
}

/** Gemini adapter: structured JSON output, server-side key only. Error text is never propagated (it could contain secrets). */
export class GeminiProvider implements AIProvider {
  readonly name = "gemini";
  readonly mode = "ai" as const;
  constructor(
    private readonly model: string,
    private readonly client: GeminiClient,
  ) {}
  static fromKey(apiKey: string, model: string) {
    return new GeminiProvider(model, new GoogleGenAI({ apiKey }) as unknown as GeminiClient);
  }
  async generate(req: ProviderRequest): Promise<ProviderResult> {
    try {
      const res = await this.client.models.generateContent({
        model: this.model,
        contents: req.prompt,
        config: {
          systemInstruction: req.system,
          maxOutputTokens: req.maxOutputTokens,
          temperature: 0.2,
          responseMimeType: "application/json",
          responseJsonSchema: simplifySchema(z.toJSONSchema(modelPlanSchema)),
          abortSignal: req.signal,
        },
      });
      if (!res.text) throw new ProviderError("invalid_output");
      return {
        raw: res.text,
        model: res.modelVersion ?? this.model,
        usage: { inputTokens: res.usageMetadata?.promptTokenCount, outputTokens: res.usageMetadata?.candidatesTokenCount },
      };
    } catch (e) {
      throw mapGeminiError(e);
    }
  }
}
