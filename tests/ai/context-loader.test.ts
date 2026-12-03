// loadContext decides WHICH services are read from the server-verified role. Services are mocked to record calls (their RLS behavior
// is covered by tests/db). Verifies least privilege per role and graceful partial failure.
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const calls: string[] = [];
const rec = (name: string, value: unknown, fail = false) =>
  vi.fn(async () => {
    calls.push(name);
    if (fail) throw new Error("db down");
    return value;
  });
const mocks = {
  incident: rec("incident", {
    id: "i1",
    name: "SIMULATED",
    status: "active",
    severity: "high",
    summary: null,
    startedAt: "2026-12-02T00:00:00Z",
    simulated: true,
  }),
  alerts: rec("alerts", []),
  shelters: rec("shelters", []),
  needs: rec("needs", []),
  requests: rec("requests", []),
  assignments: rec("assignments", []),
  resources: rec("resources", []),
  metrics: rec("metrics", { requestsByStatus: { received: 2 }, assignmentsByStatus: {}, needs: {}, shelters: {} }),
};
vi.mock("@/services/production/incidents", () => ({ getActiveIncident: () => mocks.incident() }));
vi.mock("@/services/production/alerts", () => ({ listActiveAlerts: () => mocks.alerts() }));
vi.mock("@/services/production/shelters", () => ({ listShelters: () => mocks.shelters() }));
vi.mock("@/services/production/pledges", () => ({ listNeeds: () => mocks.needs() }));
vi.mock("@/services/production/requests", () => ({ listRequests: () => mocks.requests() }));
vi.mock("@/services/production/assignments", () => ({ listAssignments: () => mocks.assignments() }));
vi.mock("@/services/production/resources", () => ({ listResources: () => mocks.resources() }));
vi.mock("@/services/production/insights", () => ({ getMetrics: () => mocks.metrics() }));

import { loadContext } from "@/lib/ai/context";
import type { SessionUser } from "@/lib/auth/session";

const u = (role: NonNullable<SessionUser["role"]>) =>
  ({
    id: "u",
    email: null,
    displayName: "x",
    storedRole: role,
    accountStatus: "approved",
    access: "granted",
    role,
    orgs: [],
    isCoordinator: false,
  }) as SessionUser & { role: typeof role };
const NOW = new Date("2026-12-02T12:00:00Z");
beforeEach(() => {
  calls.length = 0;
});

describe("loadContext least privilege", () => {
  it.each([
    ["citizen", ["requests"], ["metrics", "assignments", "resources"]],
    ["donor", [], ["requests", "metrics", "assignments", "resources"]],
    ["rescue_ngo", ["assignments", "resources"], ["metrics", "requests"]],
    ["government", ["metrics", "resources"], ["requests", "assignments"]],
  ] as const)("%s reads only its allowed sources", async (role, must, mustNot) => {
    await loadContext(u(role), NOW);
    for (const m of must) expect(calls).toContain(m);
    for (const m of mustNot) expect(calls).not.toContain(m);
    expect(calls).toEqual(expect.arrayContaining(["incident", "alerts", "shelters", "needs"]));
  });
  it("a failing source becomes missing information, not an error or a leak", async () => {
    mocks.shelters.mockImplementationOnce(async () => {
      throw new Error("secret connection string");
    });
    const ctx = await loadContext(u("citizen"), NOW);
    expect(ctx.missing.join(" ")).toMatch(/Shelters could not be loaded/);
    expect(JSON.stringify(ctx)).not.toMatch(/secret/);
  });
});
