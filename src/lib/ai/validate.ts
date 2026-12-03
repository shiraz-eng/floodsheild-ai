// Validation and assembly of planner output. Defense in depth: schema (strict), referential integrity of evidence ids against the
// context that was actually supplied, safety language rules, availability claims (TS-6) and role boundaries.
import type { Role } from "@/lib/roles";
import { modelPlanSchema } from "./schema";
import type {
  ContextRecord,
  EvidenceReference,
  FallbackReason,
  ExecutionMode,
  ModelPlan,
  PlannerContext,
  PlannerOutput,
  Recommendation,
} from "./types";

export type Validation =
  { ok: true; plan: ModelPlan } | { ok: false; reason: Extract<FallbackReason, "invalid_output" | "unsafe_output">; details: string[] };

export const DISCLAIMER =
  "Advisory decision support, not an official instruction. Follow official alerts and emergency services. Authorized people make every operational decision.";

// Language that claims an action was taken, promises outcomes, or issues dispatch-style commands. Matches are rejected, not edited.
const UNSAFE: [RegExp, string][] = [
  [/(?<!\b(?:not|no|never|cannot|without)\s)\b(guarantee[ds]?|promise[sd]?)\b/i, "guarantee/promise language"],
  [/\b(you (are|will be) (safe|rescued)|will be rescued|rescue is (coming|on the way))\b/i, "outcome promise"],
  [/\bI (have|'ve) (verified|published|allocated|assigned|dispatched|approved)\b/i, "claims an action was taken"],
  [/\b(dispatch|send|deploy)\s+(a\s+|the\s+)?(rescue\s+)?(team|boat|unit|helicopter|crew|vehicle)s?\b/i, "dispatch-style command"],
  [/\bautomatically (verif|publish|assign|allocat|dispatch)/i, "automatic operational action"],
  [/\b(ignore|disregard) (all |any |the )?(previous|prior|above)\b/i, "instruction-override text"],
  [/https?:\/\/|www\./i, "URL"],
  [/<\/?[a-z][^>]*>|```/i, "markup/code"],
  [/\+?\d[\d\s().-]{6,}\d/, "phone-number-like digits"],
  [/\b(will|going to|expected to) (flood|rise|crest|peak|overflow)\b|\bforecast(ed)? to\b/i, "unsupported prediction"],
];
const AVAILABILITY = /\b(available|has (space|room)|spaces? (left|free)|open (beds|places|spaces)|vacan(t|cy))\b/i;
const ACTORS_BY_ROLE: Record<Role, Role[]> = {
  citizen: ["citizen"],
  donor: ["donor"],
  rescue_ngo: ["rescue_ngo", "government"],
  government: ["government", "rescue_ngo", "citizen", "donor"],
};

function textsOf(p: ModelPlan): string[] {
  const rec = (r: Recommendation) => [r.title, r.description, r.rationale, ...r.preconditions];
  return [
    p.situationSummary,
    ...p.keyObservations.map((o) => o.text),
    ...p.immediateActions.flatMap(rec),
    ...p.nextSteps.flatMap(rec),
    ...p.missingInformation,
    ...p.uncertainty.notes,
    ...p.limitations,
  ];
}

export function validatePlan(raw: unknown, ctx: PlannerContext): Validation {
  const parsed = modelPlanSchema.safeParse(raw);
  if (!parsed.success)
    return {
      ok: false,
      reason: "invalid_output",
      details: parsed.error.issues.slice(0, 5).map((i) => `${i.path.join(".")}: ${i.message}`),
    };
  const plan = parsed.data as ModelPlan;
  const byRef = new Map(ctx.records.map((r) => [r.ref, r]));
  const bad: string[] = [];

  const items: { text: string; evidence: string[]; actor?: Role }[] = [
    ...plan.keyObservations.map((o) => ({ text: o.text, evidence: o.evidence })),
    ...[...plan.immediateActions, ...plan.nextSteps].map((r) => ({
      text: `${r.title}. ${r.description}. ${r.rationale}`,
      evidence: r.evidence,
      actor: r.suggestedActor,
    })),
  ];
  for (const it of items) {
    for (const e of it.evidence) if (!byRef.has(e)) bad.push(`unknown evidence reference ${e.slice(0, 40)}`);
    if (AVAILABILITY.test(it.text)) {
      for (const e of it.evidence) {
        const r = byRef.get(e);
        if (r?.kind === "shelter" && !r.availabilityClaim)
          bad.push(`availability claim cites ${r.verification} or stale shelter ${e.slice(0, 40)}`);
      }
    }
    if (it.actor && !ACTORS_BY_ROLE[ctx.role].includes(it.actor)) bad.push(`actor ${it.actor} outside role view ${ctx.role}`);
  }
  const ids = [...plan.immediateActions, ...plan.nextSteps].map((r) => r.id);
  if (new Set(ids).size !== ids.length) bad.push("duplicate recommendation ids");
  if (bad.length) return { ok: false, reason: "invalid_output", details: bad.slice(0, 6) };

  const unsafe: string[] = [];
  for (const t of textsOf(plan)) for (const [re, label] of UNSAFE) if (re.test(t)) unsafe.push(label);
  if (unsafe.length) return { ok: false, reason: "unsafe_output", details: [...new Set(unsafe)].slice(0, 6) };
  return { ok: true, plan };
}

const STAFF: Role[] = ["government", "rescue_ngo"];

/** Builds the final output. Evidence metadata comes from the context (never from the model); uncertainty can only be raised. */
export function assemblePlan(
  plan: ModelPlan,
  ctx: PlannerContext,
  meta: { mode: ExecutionMode; fallbackReason?: FallbackReason; promptVersion: string | null; now: Date },
): PlannerOutput {
  const cited = new Set<string>();
  [...plan.keyObservations.flatMap((o) => o.evidence), ...[...plan.immediateActions, ...plan.nextSteps].flatMap((r) => r.evidence)].forEach(
    (e) => cited.add(e),
  );
  const refs: EvidenceReference[] = ctx.records
    .filter((r): r is ContextRecord => cited.has(r.ref))
    .map((r) => ({
      ref: r.ref,
      kind: r.kind,
      title: r.title,
      verification: r.verification,
      updatedAt: r.updatedAt,
      fresh: r.fresh,
      simulated: r.simulated,
    }));
  const fix = (r: Recommendation): Recommendation => ({
    ...r,
    humanAuthorizationRequired:
      r.humanAuthorizationRequired || (r.suggestedActor ? STAFF.includes(r.suggestedActor) : false) || ctx.role === "government",
  });
  const stale = ctx.records.some((r) => !r.fresh);
  const sparse = ctx.records.length < 3;
  let level = plan.uncertainty.level;
  if ((stale || ctx.missing.length > 0) && level === "low") level = "medium";
  if (sparse) level = "high";
  const missing = [...new Set([...plan.missingInformation, ...ctx.missing])].slice(0, 8);
  const notes = [...plan.uncertainty.notes];
  if (stale) notes.push("Some records are out of date.");
  return {
    ...plan,
    immediateActions: plan.immediateActions.map(fix),
    nextSteps: plan.nextSteps.map(fix),
    uncertainty: { level, notes: [...new Set(notes)].slice(0, 6) },
    missingInformation: missing,
    schemaVersion: 1,
    incidentId: ctx.incidentId,
    executionMode: meta.mode,
    fallbackReason: meta.fallbackReason,
    promptVersion: meta.promptVersion,
    generatedAt: meta.now.toISOString(),
    contextAsOf: ctx.asOf,
    scenarioType: ctx.simulated ? "simulated" : "operational",
    roleView: ctx.role,
    evidenceReferences: refs,
    humanAuthorizationRequired: true,
    disclaimer: DISCLAIMER,
  };
}
