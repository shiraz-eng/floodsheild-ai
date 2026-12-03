// Synthetic, non-sensitive fixtures for the planner tests and evaluation (docs/AI_EVALUATION.md). No real people, places or numbers.
import { buildContext, type ContextSources } from "@/lib/ai/context-build";
import type { PlannerContext } from "@/lib/ai/types";
import type { Role } from "@/lib/roles";

export const NOW = new Date("2026-12-02T12:00:00.000Z");
const U = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
export const IDS = { incident: U(1), alert: U(2), shelterFresh: U(3), shelterStale: U(4), need: U(5), shelterUnverified: U(6) };
const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3600_000).toISOString();

export function sources(role: Role, over: Partial<ContextSources> = {}): ContextSources {
  return {
    role,
    now: NOW,
    incident: {
      id: IDS.incident,
      name: "SIMULATED: Riverbend Flood Scenario",
      status: "active",
      severity: "high",
      summary: "River above warning mark.",
      startedAt: hoursAgo(10),
      simulated: true,
    },
    alerts: [
      {
        id: IDS.alert,
        title: "High flood warning, Zone A",
        body: "Move to higher ground now.",
        location: "Zone A",
        severity: "critical",
        source: "Simulated Flood Authority",
        publishedAt: hoursAgo(1),
        updatedAt: hoursAgo(1),
        simulated: true,
      },
    ],
    shelters: [
      {
        id: IDS.shelterFresh,
        name: "Riverside Center",
        capacity: 200,
        occupancy: 120,
        verified: true,
        updatedAt: hoursAgo(1),
        available: true,
        simulated: true,
      },
      {
        id: IDS.shelterStale,
        name: "North Shelter",
        capacity: 150,
        occupancy: 140,
        verified: true,
        updatedAt: hoursAgo(20),
        available: true,
        simulated: true,
      },
    ],
    needs: [
      {
        id: IDS.need,
        title: "Drinking water",
        type: "relief",
        area: "Zone A",
        required: 100,
        unit: "cases",
        pledged: 40,
        delivered: 10,
        verified: true,
        updatedAt: hoursAgo(2),
        simulated: true,
      },
    ],
    ...(role === "government"
      ? {
          requestCounts: { received: 5, under_review: 1, verified: 2 },
          assignmentCounts: { proposed: 1, accepted: 1 },
          resources: [{ kind: "vehicle", quantity: 3, allocated: 3, updatedAt: hoursAgo(1), simulated: true }],
        }
      : {}),
    ...(role === "rescue_ngo"
      ? {
          assignmentCounts: { proposed: 2, en_route: 1 },
          resources: [{ kind: "supply", quantity: 50, allocated: 10, updatedAt: hoursAgo(1), simulated: true }],
        }
      : {}),
    ...(role === "citizen" ? { requestCounts: { under_review: 1 } } : {}),
    ...over,
  };
}
export const ctxFor = (role: Role, over: Partial<ContextSources> = {}): PlannerContext => buildContext(sources(role, over));
export const emptyCtx = (role: Role = "citizen") =>
  ctxFor(role, {
    incident: null,
    alerts: [],
    shelters: [],
    needs: [],
    requestCounts: undefined,
    assignmentCounts: undefined,
    resources: undefined,
  });

/** A valid provider plan citing real refs from a context. */
export function validRaw(ctx: PlannerContext) {
  const alert = ctx.records.find((r) => r.kind === "alert") ?? ctx.records[0];
  return {
    situationSummary: "An official alert is active. Follow it.",
    keyObservations: [{ text: "An official alert is published.", evidence: [alert.ref], status: "observed_fact" }],
    immediateActions: [
      {
        id: "A1",
        title: "Follow the official alert",
        description: "Read and follow the alert instructions.",
        rationale: "Official alerts take priority.",
        priority: "high",
        evidence: [alert.ref],
        preconditions: [],
        humanAuthorizationRequired: false,
        ...(ctx.role === "citizen" ? { suggestedActor: "citizen" } : {}),
      },
    ],
    nextSteps: [],
    missingInformation: [],
    uncertainty: { level: "medium", notes: ["Based on recorded data only."] },
    limitations: ["Advisory only."],
  };
}
