// Planner contracts (docs/AI_ARCHITECTURE.md). Types and the provider interface only: there is NO Gemini integration,
// no API call and no key handling in Phase 5. The UI today renders canned demo output labeled "simulated".
import type { DbEnum } from "@/types/database";

export type PlannerMode = DbEnum<"planner_mode">; // "ai" | "fallback"
export type FallbackReason = DbEnum<"fallback_reason">;
export type Confidence = "low" | "medium" | "high";

/** Reference ids look like `alert:<id>`, `shelter:<id>`, `needs:<id>`, `reports:<aggregate>`. */
export type EvidenceRef = string;

export interface PlannerItem {
  text: string; // <= 280 chars
  evidence: EvidenceRef[]; // at least one (validated server-side)
  confidence: Confidence;
  suggestedActor?: DbEnum<"app_role">;
}

export interface PlannerOutput {
  mode: PlannerMode;
  fallbackReason?: FallbackReason;
  generatedAt: string;
  simulated: true;
  incidentId: string;
  roleView: DbEnum<"app_role">;
  sections: { happening: PlannerItem[]; doNow: PlannerItem[]; doNext: PlannerItem[] };
  uncertainty: { level: Confidence; notes: string[] };
  dataFreshness: { oldestRecordAt: string; newestRecordAt: string };
  /** Always required: the planner never authorizes or executes dispatch (TS-4). */
  humanReview: { required: true; reason: string };
  disclaimer: string;
}

export interface PlannerInput {
  incidentId: string;
  roleView: DbEnum<"app_role">;
  /** Role-scoped, de-identified records (<= 30), each with a stable evidence ref. */
  context: { ref: EvidenceRef; kind: string; summary: string; updatedAt: string }[];
}

/** Provider-independent adapter (Gemini is one future implementation; the deterministic rule set is the other). */
export interface AIProvider {
  readonly name: string;
  generate(input: PlannerInput, opts: { timeoutMs: number; signal?: AbortSignal }): Promise<unknown>;
}
