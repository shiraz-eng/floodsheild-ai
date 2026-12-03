import "server-only";
import { createClient } from "@/lib/supabase/server";
import { unwrap } from "./errors";

export interface AuditRow {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  actorId: string | null;
  createdAt: string;
  simulated: boolean;
}

/** Audit rows hold ids/roles/statuses only (no free text). RLS: government, organization-scoped. */
export async function listAudit(limit = 100): Promise<AuditRow[]> {
  const sb = await createClient();
  const rows = unwrap(
    await sb
      .from("audit_events")
      .select("id,action,entity_type,entity_id,actor_id,created_at,simulated")
      .order("created_at", { ascending: false })
      .limit(limit),
  ) as {
    id: string;
    action: string;
    entity_type: string;
    entity_id: string | null;
    actor_id: string | null;
    created_at: string;
    simulated: boolean;
  }[];
  return rows.map((r) => ({
    id: r.id,
    action: r.action,
    entityType: r.entity_type,
    entityId: r.entity_id,
    actorId: r.actor_id,
    createdAt: r.created_at,
    simulated: r.simulated,
  }));
}

export interface Metrics {
  requestsByStatus: Record<string, number>;
  assignmentsByStatus: Record<string, number>;
  needs: { total: number; required: number; pledged: number; delivered: number };
  shelters: { total: number; verified: number; capacity: number; occupancy: number };
}
const tally = (xs: { status: string }[]) => xs.reduce<Record<string, number>>((m, x) => ((m[x.status] = (m[x.status] ?? 0) + 1), m), {});

/** Counts derived from the rows the caller is authorized to read (no hard-coded numbers). Empty tables give zeros, not fake data. */
export async function getMetrics(): Promise<Metrics> {
  const sb = await createClient();
  const [rq, as, nd, sh] = await Promise.all([
    sb.from("help_requests").select("status"),
    sb.from("rescue_assignments").select("status"),
    sb.from("needs").select("quantity_required,quantity_pledged,quantity_delivered"),
    sb.from("shelters").select("capacity,occupancy,verification_status"),
  ]);
  const requests = unwrap(rq) as { status: string }[];
  const assignments = unwrap(as) as { status: string }[];
  const needs = unwrap(nd) as { quantity_required: number | null; quantity_pledged: number; quantity_delivered: number }[];
  const shelters = unwrap(sh) as { capacity: number; occupancy: number; verification_status: string }[];
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  return {
    requestsByStatus: tally(requests),
    assignmentsByStatus: tally(assignments),
    needs: {
      total: needs.length,
      required: sum(needs.map((n) => n.quantity_required ?? 0)),
      pledged: sum(needs.map((n) => n.quantity_pledged)),
      delivered: sum(needs.map((n) => n.quantity_delivered)),
    },
    shelters: {
      total: shelters.length,
      verified: shelters.filter((s) => s.verification_status === "verified").length,
      capacity: sum(shelters.map((s) => s.capacity)),
      occupancy: sum(shelters.map((s) => s.occupancy)),
    },
  };
}
