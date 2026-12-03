import "server-only";
import { aiConfig, type AiConfig } from "./config";
import { GeminiProvider } from "./gemini";
import { MockProvider } from "./mock";
import type { AIProvider, FallbackReason } from "./types";

/**
 * Chooses the provider from server configuration only. Returns `provider: null` with the reason when AI must not be called:
 *  - rules (default), or gemini selected without a key / model / adapter => deterministic fallback.
 */
export function selectProvider(cfg: AiConfig = aiConfig()): { provider: AIProvider | null; reason?: FallbackReason } {
  if (cfg.AI_PROVIDER === "rules") return { provider: null, reason: "disabled" };
  if (cfg.AI_PROVIDER === "mock") {
    if (process.env.NODE_ENV === "production") return { provider: null, reason: "disabled" }; // the mock is for tests/dev only
    return {
      provider: new MockProvider(() => {
        throw new Error("mock provider has no handler");
      }),
      reason: undefined,
    };
  }
  if (!cfg.GEMINI_API_KEY) return { provider: null, reason: "no_key" };
  if (!cfg.GEMINI_MODEL) return { provider: null, reason: "unsupported_model" };
  return { provider: GeminiProvider.fromKey(cfg.GEMINI_API_KEY, cfg.GEMINI_MODEL) };
}
