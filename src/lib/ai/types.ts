// Planner v1 contracts (docs/AI_ARCHITECTURE.md, docs/AI_PLANNER.md). Types only: safe to import anywhere.
import type { Role } from "@/lib/roles";

export type ExecutionMode = "ai" | "rule_fallback" | "mock";
export type FallbackReason =
  | "disabled"
  | "no_key"
  | "invalid_credentials"
  | "rate_limit"
  | "timeout"
  | "network"
  | "invalid_output"
  | "unsupported_model"
  | "unsafe_output"
  | "insufficient_context"
  | "provider_error";
export type ProviderErrorCode =
  | "disabled"
  | "no_key"
  | "invalid_credentials"
  | "rate_limit"
  | "timeout"
  | "network"
  | "invalid_output"
  | "unsupported_model"
  | "provider_error";

export class ProviderError extends Error {
  constructor(
    public readonly code: ProviderErrorCode,
    message = code,
  ) {
    super(message);
    this.name = "ProviderError";
  }
}

export type RecordKind = "incident" | "alert" | "shelter" | "need" | "request_aggregate" | "assignment_aggregate" | "resource_aggregate";
export type Verification = "official" | "verified" | "unverified" | "not_applicable";

/** One authorized, minimized fact available to the planner. `ref` is the only identifier the model may cite. */
export interface ContextRecord {
  ref: string; // e.g. alert:<uuid>, shelter:<uuid>, need:<uuid>, agg:requests:<status>
  kind: RecordKind;
  title: string; // short, no personal data
  summary: string; // bounded text built by the server from structured fields (never raw citizen text)
  verification: Verification;
  updatedAt: string;
  fresh: boolean;
  simulated: boolean;
  /** True when the record states that a shelter/resource has space (only allowed when verified and fresh). */
  availabilityClaim?: boolean;
  /** Small structured numbers used by the deterministic rules (and shown to the model); never free text. */
  facts?: Record<string, number | string | boolean>;
}

export interface PlannerContext {
  incidentId: string | null;
  incidentName: string | null;
  role: Role;
  asOf: string;
  records: ContextRecord[];
  /** Plain-language gaps the server already knows about (e.g. "No shelter data"). */
  missing: string[];
  simulated: boolean;
}

export interface Usage {
  inputTokens?: number;
  outputTokens?: number;
}
export interface ProviderRequest {
  system: string;
  prompt: string;
  maxOutputTokens: number;
  timeoutMs: number;
  signal?: AbortSignal;
}
export interface ProviderResult {
  raw: unknown;
  usage?: Usage;
  model?: string;
}

/** Provider-independent adapter. Implementations are server-side only and never receive credentials from the client. */
export interface AIProvider {
  readonly name: string;
  readonly mode: Exclude<ExecutionMode, "rule_fallback">;
  generate(req: ProviderRequest): Promise<ProviderResult>;
}

export type Priority = "high" | "medium" | "low";
export interface Observation {
  text: string;
  evidence: string[];
  status: "observed_fact" | "unverified" | "unknown";
}
export interface Recommendation {
  id: string;
  title: string;
  description: string;
  rationale: string;
  priority: Priority;
  evidence: string[];
  preconditions: string[];
  humanAuthorizationRequired: boolean;
  suggestedActor?: Role;
}
/** What a provider (or the rule engine) produces. Evidence metadata is NOT part of it: the server derives it from the context. */
export interface ModelPlan {
  situationSummary: string;
  keyObservations: Observation[];
  immediateActions: Recommendation[];
  nextSteps: Recommendation[];
  missingInformation: string[];
  uncertainty: { level: "low" | "medium" | "high"; notes: string[] };
  limitations: string[];
}
export interface EvidenceReference {
  ref: string;
  kind: RecordKind;
  title: string;
  verification: Verification;
  updatedAt: string;
  fresh: boolean;
  simulated: boolean;
}

export interface PlannerOutput extends ModelPlan {
  schemaVersion: 1;
  incidentId: string | null;
  executionMode: ExecutionMode;
  fallbackReason?: FallbackReason;
  promptVersion: string | null;
  generatedAt: string;
  contextAsOf: string;
  scenarioType: "simulated" | "operational";
  roleView: Role;
  evidenceReferences: EvidenceReference[];
  /** Always true: the planner never authorizes or executes an operational action. */
  humanAuthorizationRequired: true;
  disclaimer: string;
}
