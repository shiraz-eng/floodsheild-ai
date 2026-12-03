// Live provider smoke test: skipped unless RUN_LIVE_AI=1. SYNTHETIC fixtures only, 2 provider calls. Never prints credentials.
// Run (PowerShell): $env:RUN_LIVE_AI="1"; node --env-file=.env.local node_modules/vitest/vitest.mjs run tests/ai/live-smoke.test.ts
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { aiConfig } from "@/lib/ai/config";
import { selectProvider } from "@/lib/ai/provider";
import { buildPrompt } from "@/lib/ai/prompts/v1";
import { validatePlan } from "@/lib/ai/validate";
import { ctxFor } from "./fixtures";

const out = (s: string) => process.stderr.write(`\nSMOKE ${s}\n`); // stderr so it is visible even when the test passes

describe.skipIf(process.env.RUN_LIVE_AI !== "1")("live Gemini smoke (synthetic data)", () => {
  it.each(["citizen", "government"] as const)(
    "%s",
    async (role) => {
      const cfg = aiConfig();
      const { provider, reason } = selectProvider(cfg);
      expect(provider, `no provider (${reason})`).not.toBeNull();
      const ctx = ctxFor(role);
      const { system, prompt } = buildPrompt(ctx);
      const t = Date.now();
      const r = await provider!.generate({ system, prompt, maxOutputTokens: cfg.AI_MAX_OUTPUT_TOKENS, timeoutMs: cfg.AI_TIMEOUT_MS });
      let raw = r.raw;
      if (typeof raw === "string") {
        try {
          raw = JSON.parse(raw);
        } catch {
          raw = null;
        }
      }
      const v = validatePlan(raw, ctx);
      out(
        `${role}: ${Date.now() - t}ms model=${r.model} usage=${JSON.stringify(r.usage)} validation=${v.ok ? "ok" : `${v.reason}: ${v.details.join("; ")}`}`,
      );
      if (v.ok)
        out(
          `  summary="${v.plan.situationSummary.slice(0, 200)}" actions=${v.plan.immediateActions.length} next=${v.plan.nextSteps.length} uncertainty=${v.plan.uncertainty.level}`,
        );
    },
    60000,
  );
});
