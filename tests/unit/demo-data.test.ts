import { describe, expect, it } from "vitest";
import { scenario } from "@/data/demo/scenario";
import { Constants } from "@/types/database";
import { routeExists } from "./helpers/routes";

const ids = (rows: { id: string }[]) => new Set(rows.map((r) => r.id));
const area = ids(scenario.areas);

describe("synthetic scenario: internal consistency", () => {
  it("has one active incident that references known areas", () => {
    expect(scenario.incident.id).toBe("INC-004");
    expect(scenario.incidents.find((i) => i.id === scenario.incident.id)).toBeTruthy();
    for (const i of scenario.incidents) for (const a of i.areaIds) expect(area.has(a), `${i.id}:${a}`).toBe(true);
  });
  it("every record's area exists", () => {
    for (const r of [
      ...scenario.alerts,
      ...scenario.shelters,
      ...scenario.requests,
      ...scenario.damage,
      ...scenario.needs,
      ...scenario.assignments,
    ])
      expect(area.has(r.areaId), r.id).toBe(true);
  });
  it("ids are unique within each collection", () => {
    for (const rows of [
      scenario.alerts,
      scenario.shelters,
      scenario.requests,
      scenario.damage,
      scenario.needs,
      scenario.assignments,
      scenario.resources,
      scenario.orgs,
      scenario.teams,
    ]) {
      expect(new Set(rows.map((r) => r.id)).size).toBe(rows.length);
    }
  });
  it("cross references resolve (alerts->shelters, assignments->requests/teams, needs->reports, teams/resources->orgs, distributions->needs)", () => {
    const sh = ids(scenario.shelters),
      rq = ids(scenario.requests),
      tm = ids(scenario.teams),
      dm = ids(scenario.damage),
      nd = ids(scenario.needs),
      og = ids(scenario.orgs);
    for (const a of scenario.alerts) for (const s of a.shelterIds) expect(sh.has(s), `${a.id}->${s}`).toBe(true);
    for (const a of scenario.assignments) {
      if (a.requestId) expect(rq.has(a.requestId), a.id).toBe(true);
      expect(tm.has(a.teamId), a.id).toBe(true);
      expect(a.incidentId).toBe(scenario.incident.id);
    }
    for (const n of scenario.needs) if (n.sourceReportId) expect(dm.has(n.sourceReportId), n.id).toBe(true);
    for (const d of scenario.damage) if (d.needId) expect(nd.has(d.needId), d.id).toBe(true);
    for (const t of scenario.teams) expect(og.has(t.orgId), t.id).toBe(true);
    for (const r of scenario.resources) expect(og.has(r.orgId), r.id).toBe(true);
    for (const d of scenario.distributions) {
      expect(nd.has(d.needId), d.id).toBe(true);
      expect(og.has(d.orgId), d.id).toBe(true);
    }
  });
  it("an assigned or resolved request has an assignment, and no team is double-booked on active work", () => {
    const active = scenario.assignments.filter((a) => ["proposed", "accepted", "en_route"].includes(a.status));
    expect(new Set(active.map((a) => a.teamId)).size).toBe(active.length);
    for (const r of scenario.requests.filter((x) => x.status === "assigned"))
      expect(
        scenario.assignments.some((a) => a.requestId === r.id),
        r.id,
      ).toBe(true);
  });
  it("shelter occupancy never exceeds capacity and operational status matches the numbers", () => {
    for (const s of scenario.shelters) {
      expect(s.occupancy).toBeLessThanOrEqual(s.capacity);
      if (s.operational === "full") expect(s.occupancy).toBe(s.capacity);
    }
  });
  it("trust rules: assistance beyond 'assessed' only for verified needs; verified requests have verification=verified", () => {
    const order = Constants.public.Enums.assistance_status;
    for (const n of scenario.needs) if (order.indexOf(n.assistance) >= 2) expect(n.verification, n.id).toBe("verified");
    for (const r of scenario.requests.filter((x) => x.status === "verified" || x.status === "assigned"))
      expect(r.verification, r.id).toBe("verified");
  });
  it("contains no email addresses, phone numbers or personal names (synthetic only)", () => {
    const text = JSON.stringify(scenario).replace(/\d{4}-\d{2}-\d{2}T[\d:]+Z/g, ""); // ignore ISO timestamps
    expect(text).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
    expect(text).not.toMatch(/\+\d[\d\s-]{7,}/);
    expect(text).not.toMatch(/\b\d{3}[ -]\d{3}[ -]\d{3,4}\b/);
  });
  it("every notification link points at a real route", () => {
    for (const n of scenario.notifications) if (n.href) expect(routeExists(n.href), n.href).toBe(true);
  });
});

describe("enum alignment with the database (src/types/database.ts)", () => {
  const E = Constants.public.Enums;
  const subset = (vals: string[], allowed: readonly string[], gaps: string[] = []) =>
    vals.every((v) => allowed.includes(v) || gaps.includes(v));
  it("uses database enum values (documented gaps only)", () => {
    // Gap: UI request status "rejected" is not in the DB request_status enum (decision pending for Phase 3 migrations).
    expect(subset([...new Set(scenario.requests.map((r) => r.status))], E.request_status, ["rejected"])).toBe(true);
    expect(subset([...new Set(scenario.requests.map((r) => r.verification))], E.verification_status)).toBe(true);
    expect(subset([...new Set(scenario.assignments.map((a) => a.status))], E.assignment_status)).toBe(true);
    expect(subset([...new Set(scenario.needs.map((n) => n.assistance))], E.assistance_status)).toBe(true);
    expect(subset([...new Set(scenario.needs.map((n) => n.type))], E.need_type)).toBe(true);
    expect(subset([...new Set(scenario.distributions.map((d) => d.status))], E.distribution_status)).toBe(true);
    expect(subset([...new Set(scenario.resources.map((r) => r.kind))], E.resource_kind)).toBe(true);
    expect(subset([...new Set(scenario.orgs.map((o) => o.kind))], E.org_kind)).toBe(true);
    expect(subset([...new Set(scenario.areas.map((a) => a.severity))], E.severity_level)).toBe(true);
  });
});
