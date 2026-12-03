import "server-only";
import type { SessionUser } from "@/lib/auth/session";
import { getActiveIncident } from "@/services/production/incidents";
import { listActiveAlerts } from "@/services/production/alerts";
import { listShelters } from "@/services/production/shelters";
import { listNeeds } from "@/services/production/pledges";
import { listRequests } from "@/services/production/requests";
import { listAssignments } from "@/services/production/assignments";
import { listResources } from "@/services/production/resources";
import { getMetrics } from "@/services/production/insights";
import { buildContext, type ContextSources } from "./context-build";
import type { PlannerContext } from "./types";

const tally = (xs: { status: string }[]) => xs.reduce<Record<string, number>>((m, x) => ((m[x.status] = (m[x.status] ?? 0) + 1), m), {});

/**
 * Loads role-scoped data through the CALLER's RLS-bound client (the same services the portals use), never the service role.
 * Which sources are read is decided here from the server-verified role; nothing comes from the request body.
 * A failing source becomes "unavailable" information rather than an error, so a partial context still yields a safe plan.
 */
export async function loadContext(
  user: SessionUser & { role: NonNullable<SessionUser["role"]> },
  now = new Date(),
): Promise<PlannerContext> {
  const unavailable: string[] = [];
  const safe = async <T>(label: string, f: () => Promise<T>, fallback: T): Promise<T> => {
    try {
      return await f();
    } catch {
      unavailable.push(`${label} could not be loaded.`);
      return fallback;
    }
  };
  const role = user.role;
  const incident = await safe("Incident", getActiveIncident, null);
  const [alerts, shelters, needs] = await Promise.all([
    safe("Alerts", listActiveAlerts, []),
    safe("Shelters", listShelters, []),
    role === "donor" || role === "government" || role === "rescue_ngo" || role === "citizen"
      ? safe("Needs", listNeeds, [])
      : Promise.resolve([]),
  ]);
  const src: ContextSources = {
    role,
    now,
    incident,
    alerts,
    shelters,
    needs,
    unavailable,
  };

  if (role === "government") {
    const m = await safe("Operational counts", getMetrics, null);
    if (m) {
      src.requestCounts = m.requestsByStatus;
      src.assignmentCounts = m.assignmentsByStatus;
    }
    src.resources = await safe("Resources", listResources, []);
  } else if (role === "rescue_ngo") {
    src.assignmentCounts = tally(await safe("Assignments", () => listAssignments(), []));
    src.resources = await safe("Resources", listResources, []);
  } else if (role === "citizen") {
    src.requestCounts = tally(await safe("Your requests", listRequests, []));
  }
  // donor: needs + alerts only (verified, de-identified). No request, assignment or resource data.
  return buildContext(src);
}
