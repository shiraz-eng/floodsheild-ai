import { z } from "zod";
import { ROLES } from "@/lib/roles";

const ref = z.string().min(3).max(80);
const text = (n: number) => z.string().trim().min(1).max(n);

const observation = z
  .object({ text: text(280), evidence: z.array(ref).min(1).max(6), status: z.enum(["observed_fact", "unverified", "unknown"]) })
  .strict();
const recommendation = z
  .object({
    id: z.string().trim().min(1).max(20),
    title: text(80),
    description: text(280),
    rationale: text(280),
    priority: z.enum(["high", "medium", "low"]),
    evidence: z.array(ref).min(1).max(6),
    preconditions: z.array(text(160)).max(4),
    humanAuthorizationRequired: z.boolean(),
    suggestedActor: z.enum(ROLES).optional(),
  })
  .strict();

/** Strict schema for what a provider may return. Unknown keys are rejected (no smuggled fields such as "action" or "sql"). */
export const modelPlanSchema = z
  .object({
    situationSummary: text(600),
    keyObservations: z.array(observation).max(8),
    immediateActions: z.array(recommendation).max(6),
    nextSteps: z.array(recommendation).max(6),
    missingInformation: z.array(text(200)).max(8),
    uncertainty: z.object({ level: z.enum(["low", "medium", "high"]), notes: z.array(text(200)).max(6) }).strict(),
    limitations: z.array(text(200)).max(6),
  })
  .strict();

/** The only request body accepted by POST /api/planner. Role and identity always come from the server session. */
export const plannerRequestSchema = z.object({ incidentId: z.uuid().optional() }).strict();
