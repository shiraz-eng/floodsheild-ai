// Planner orchestration. Pure of framework code: everything environmental (context loading, provider, clock, limiter, audit) is injected,
// so the same flow is tested with fixtures and a mock provider. Order: limits -> context -> cache -> provider -> validate -> fallback.
import { AppError } from "@/lib/errors";
import { PROMPT_VERSION, buildPrompt } from "./prompts/v1";
import { contextFingerprint } from "./context-build";
import { ruleBasedPlan } from "./rules";
import { assemblePlan, validatePlan } from "./validate";
import { ProviderError } from "./types";
import type { AIProvider, FallbackReason, PlannerContext, PlannerOutput, ProviderErrorCode, Usage } from "./types";
import type { Role } from "@/lib/roles";

export interface AuditEntry {
  requestId: string;
  actorId: string;
  incidentId: string | null;
  role: Role;
  mode: PlannerOutput["executionMode"];
  promptVersion: string | null;
  model: string | null;
  latencyMs: number;
  usage?: Usage;
  outcome: "ok" | "fallback";
  fallbackReason?: FallbackReason;
  validation: "ok" | "invalid_output" | "unsafe_output" | "not_run";
}
export interface PlannerDeps {
  now: () => Date;
  loadContext: () => Promise<PlannerContext>;
  provider: AIProvider | null;
  /** Why there is no provider (disabled / no_key / ...), reported as the fallback reason. */
  noProviderReason?: FallbackReason;
  cfg: { timeoutMs: number; maxOutputTokens: number; userLimitPerMin: number; dailyLimit: number; userDailyLimit?: number };
  allow: (key: string, limit: number, windowMs: number) => boolean;
  cache: Map<string, { at: number; output: PlannerOutput }>;
  audit: (e: AuditEntry) => Promise<void> | void;
  requestId: string;
}

const CACHE_MS = 60_000;
const TRANSIENT: ProviderErrorCode[] = ["network", "provider_error"];

function withTimeout<T>(run: (signal: AbortSignal) => Promise<T>, ms: number): Promise<T> {
  const ac = new AbortController();
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => {
      ac.abort();
      reject(new ProviderError("timeout"));
    }, ms);
    run(ac.signal).then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      },
    );
  });
}

export async function runPlanner(
  deps: PlannerDeps,
  user: { id: string; role: Role },
  req: { incidentId?: string },
): Promise<PlannerOutput> {
  const started = Date.now();
  if (!deps.allow(`planner:user:${user.id}`, deps.cfg.userLimitPerMin, 60_000))
    throw new AppError("RATE_LIMITED", "You are requesting plans too quickly. Please wait a minute.");
  const ctx = await deps.loadContext();
  if (req.incidentId && req.incidentId !== ctx.incidentId) throw new AppError("NOT_FOUND", "That incident is not available.");

  const key = `${user.id}:${contextFingerprint(ctx)}`; // per user: never shared across users or roles
  const hit = deps.cache.get(key);
  if (hit && started - hit.at < CACHE_MS) return hit.output;

  const now = deps.now();
  let reason: FallbackReason | undefined;
  let validation: AuditEntry["validation"] = "not_run";
  let usage: Usage | undefined;
  let model: string | null = null;
  let output: PlannerOutput | null = null;

  if (ctx.records.length === 0)
    reason = "insufficient_context"; // nothing to ground a model on: no external call
  else if (
    !deps.allow(`planner:userday:${user.id}`, deps.cfg.userDailyLimit ?? 30, 86_400_000) ||
    !deps.allow("planner:daily", deps.cfg.dailyLimit, 86_400_000)
  )
    reason = "rate_limit"; // per-user or shared budget reached: rules only (one user cannot exhaust the shared budget alone: SEC-AI-02)
  else if (!deps.provider) reason = deps.noProviderReason ?? "disabled";
  else {
    const { system, prompt } = buildPrompt(ctx);
    const attempt = () =>
      withTimeout(
        (signal) =>
          deps.provider!.generate({ system, prompt, maxOutputTokens: deps.cfg.maxOutputTokens, timeoutMs: deps.cfg.timeoutMs, signal }),
        deps.cfg.timeoutMs,
      );
    try {
      let res;
      try {
        res = await attempt();
      } catch (e) {
        if (e instanceof ProviderError && TRANSIENT.includes(e.code) && Date.now() - started < deps.cfg.timeoutMs / 2)
          res = await attempt(); // one bounded retry
        else throw e;
      }
      usage = res.usage;
      model = res.model ?? null;
      let raw = res.raw;
      if (typeof raw === "string") {
        try {
          raw = JSON.parse(raw);
        } catch {
          raw = null;
        }
      }
      const v = validatePlan(raw, ctx);
      if (v.ok) {
        validation = "ok";
        output = assemblePlan(v.plan, ctx, { mode: deps.provider.mode, promptVersion: PROMPT_VERSION, now });
      } else {
        validation = v.reason;
        reason = v.reason;
      }
    } catch (e) {
      reason = e instanceof ProviderError ? e.code : "provider_error";
    }
  }

  if (!output) {
    let plan = ruleBasedPlan(ctx);
    const v = validatePlan(plan, ctx);
    if (!v.ok) plan = { ...ruleBasedPlan({ ...ctx, records: [], missing: ["Reliable records could not be assembled."] }) }; // last-resort safe response
    output = assemblePlan(plan, ctx, { mode: "rule_fallback", fallbackReason: reason ?? "disabled", promptVersion: null, now });
  }
  await deps.audit({
    requestId: deps.requestId,
    actorId: user.id,
    incidentId: ctx.incidentId,
    role: user.role,
    mode: output.executionMode,
    promptVersion: output.promptVersion,
    model,
    latencyMs: Date.now() - started,
    usage,
    outcome: output.executionMode === "rule_fallback" ? "fallback" : "ok",
    fallbackReason: output.fallbackReason,
    validation,
  });
  deps.cache.set(key, { at: started, output });
  if (deps.cache.size > 200) deps.cache.delete(deps.cache.keys().next().value as string);
  return output;
}
