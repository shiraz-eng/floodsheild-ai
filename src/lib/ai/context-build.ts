// Pure context assembly: takes ALREADY authorized, role-scoped rows (fetched through the caller's RLS client) and produces a bounded,
// minimized PlannerContext. No I/O, no clock reads (time is injected), so it is deterministic and unit-testable.
import type { Role } from "@/lib/roles";
import { cleanText } from "./sanitize";
import type { ContextRecord, PlannerContext } from "./types";

export const MAX_RECORDS = 30;
export const SHELTER_FRESH_MIN = 6 * 60;

export interface ContextSources {
  role: Role;
  now: Date;
  incident: {
    id: string;
    name: string;
    status: string;
    severity: string;
    summary: string | null;
    startedAt: string;
    simulated: boolean;
  } | null;
  alerts: {
    id: string;
    title: string;
    body: string;
    location: string;
    severity: string;
    source: string;
    publishedAt: string | null;
    updatedAt: string;
    simulated: boolean;
  }[];
  shelters: {
    id: string;
    name: string;
    capacity: number;
    occupancy: number;
    verified: boolean;
    updatedAt: string;
    available: boolean;
    simulated: boolean;
  }[];
  needs: {
    id: string;
    title: string;
    type: string;
    area: string;
    required: number | null;
    unit: string | null;
    pledged: number;
    delivered: number;
    verified: boolean;
    updatedAt: string;
    simulated: boolean;
  }[];
  /** Government only: counts by status (aggregates; no report text). Citizens: counts of their OWN requests. */
  requestCounts?: Record<string, number>;
  assignmentCounts?: Record<string, number>;
  resources?: { kind: string; quantity: number; allocated: number; updatedAt: string; simulated: boolean }[];
  /** Per-source failures already known to the loader, reported as missing information. */
  unavailable?: string[];
}

const iso = (d: string) => new Date(d).toISOString();
const ageMin = (now: Date, at: string) => (now.getTime() - new Date(at).getTime()) / 60000;
const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);

export function buildContext(src: ContextSources): PlannerContext {
  const { now, role } = src;
  const recs: ContextRecord[] = [];
  const missing: string[] = [...(src.unavailable ?? [])];

  if (src.incident) {
    const i = src.incident;
    recs.push({
      ref: `incident:${i.id}`,
      kind: "incident",
      title: cleanText(i.name, 80),
      summary: cleanText(`Incident status ${i.status}, severity ${i.severity}.${i.summary ? ` ${i.summary}` : ""}`, 320),
      verification: "official",
      updatedAt: iso(i.startedAt),
      fresh: true,
      simulated: i.simulated,
    });
  } else missing.push("No active incident is recorded.");

  const alerts = src.alerts.slice(0, 8);
  for (const a of alerts) {
    recs.push({
      ref: `alert:${a.id}`,
      kind: "alert",
      title: cleanText(a.title, 100),
      summary: cleanText(`${a.severity} official alert for ${a.location} from ${a.source}: ${a.body}`, 320),
      verification: "official",
      updatedAt: iso(a.publishedAt ?? a.updatedAt),
      fresh: true,
      simulated: a.simulated,
    });
  }
  if (alerts.length === 0) missing.push("No active official alerts are published.");

  const shelters = src.shelters.slice(0, 8);
  for (const s of shelters) {
    const fresh = ageMin(now, s.updatedAt) <= SHELTER_FRESH_MIN;
    const available = s.verified && fresh && s.occupancy < s.capacity && s.available;
    recs.push({
      ref: `shelter:${s.id}`,
      kind: "shelter",
      title: cleanText(s.name, 100),
      summary: `${s.verified ? "Verified" : "Unverified"} shelter: ${s.occupancy} of ${s.capacity} places used (${pct(s.occupancy, s.capacity)}%). ${fresh ? "Update is recent." : "Update is out of date."}`,
      verification: s.verified ? "verified" : "unverified",
      updatedAt: iso(s.updatedAt),
      fresh,
      simulated: s.simulated,
      availabilityClaim: available,
      facts: { used: s.occupancy, capacity: s.capacity },
    });
  }
  if (shelters.length === 0) missing.push("No shelter information is available.");
  else if (shelters.every((s) => ageMin(now, s.updatedAt) > SHELTER_FRESH_MIN))
    missing.push("All shelter occupancy updates are out of date.");

  for (const n of src.needs.slice(0, 8)) {
    const remaining = n.required != null ? Math.max(0, n.required - n.pledged) : null;
    recs.push({
      ref: `need:${n.id}`,
      kind: "need",
      title: cleanText(n.title, 100),
      summary: cleanText(
        `${n.verified ? "Verified" : "Unverified"} ${n.type} need in ${n.area}.${n.required != null ? ` Required ${n.required} ${n.unit ?? ""}; pledged ${n.pledged} (committed, not delivered); delivered ${n.delivered} (confirmed); still unpledged ${remaining}.` : " Quantity not specified."}`,
        320,
      ),
      verification: n.verified ? "verified" : "unverified",
      updatedAt: iso(n.updatedAt),
      fresh: true,
      simulated: n.simulated,
      facts: { required: n.required ?? 0, pledged: n.pledged, delivered: n.delivered, unpledged: remaining ?? 0, unit: n.unit ?? "" },
    });
  }

  const stamp = iso(now.toISOString());
  const sim = src.incident?.simulated ?? true;
  const countRecs = (prefix: string, counts: Record<string, number> | undefined, label: string, verifiedStatuses: string[]) => {
    if (!counts) return;
    for (const [status, n] of Object.entries(counts).slice(0, 8)) {
      recs.push({
        ref: `agg:${prefix}:${status}`,
        kind: prefix === "assignments" ? "assignment_aggregate" : "request_aggregate",
        title: `${label}: ${status.replace(/_/g, " ")}`,
        summary: `${n} ${label.toLowerCase()} with status ${status.replace(/_/g, " ")}. Counts only; no report details.`,
        verification: verifiedStatuses.includes(status) ? "verified" : "unverified",
        updatedAt: stamp,
        fresh: true,
        simulated: sim,
        facts: { count: n, status },
      });
    }
  };
  countRecs("requests", src.requestCounts, role === "citizen" ? "Your help requests" : "Help requests", [
    "verified",
    "assigned",
    "resolved",
  ]);
  countRecs("assignments", src.assignmentCounts, "Assignments", ["proposed", "accepted", "en_route", "completed", "declined"]);

  if (src.resources?.length) {
    const byKind = new Map<string, { q: number; a: number; at: string; sim: boolean }>();
    for (const r of src.resources) {
      const c = byKind.get(r.kind) ?? { q: 0, a: 0, at: r.updatedAt, sim: r.simulated };
      c.q += r.quantity;
      c.a += r.allocated;
      if (r.updatedAt > c.at) c.at = r.updatedAt;
      byKind.set(r.kind, c);
    }
    for (const [kind, c] of [...byKind].slice(0, 6)) {
      recs.push({
        ref: `agg:resources:${kind}`,
        kind: "resource_aggregate",
        title: `Resources: ${kind}`,
        summary: `${c.q} total, ${c.a} allocated, ${c.q - c.a} unallocated (organization-reported).`,
        verification: "not_applicable",
        updatedAt: iso(c.at),
        fresh: ageMin(now, c.at) <= SHELTER_FRESH_MIN,
        simulated: c.sim,
        facts: { total: c.q, allocated: c.a },
      });
    }
  }

  const bounded = recs.slice(0, MAX_RECORDS);
  return {
    incidentId: src.incident?.id ?? null,
    incidentName: src.incident ? cleanText(src.incident.name, 80) : null,
    role,
    asOf: now.toISOString(),
    records: bounded,
    missing: missing.slice(0, 8),
    simulated: bounded.every((r) => r.simulated),
  };
}

/** Stable hash input for duplicate protection (no personal data involved: derived from refs and timestamps only). */
export function contextFingerprint(ctx: PlannerContext): string {
  return `${ctx.role}|${ctx.incidentId}|${ctx.records.map((r) => `${r.ref}@${r.updatedAt}`).join(",")}`;
}
