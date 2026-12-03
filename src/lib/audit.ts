import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Best-effort security audit write for events the database cannot see (e.g. an authorization failure rejected before any query).
 * Uses the server-only service-role client. Records ids, actions and outcomes only: never passwords, tokens or free text.
 * Failure to log never changes the authorization decision.
 */
export async function logSecurityEvent(e: {
  actorId: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  organizationId?: string | null;
  outcome: "success" | "denied" | "failure";
}) {
  try {
    const admin = createAdminClient();
    await admin.from("audit_events").insert({
      actor_id: e.actorId,
      action: e.action,
      entity_type: e.entityType,
      entity_id: e.entityId ?? null,
      organization_id: e.organizationId ?? null,
      outcome: e.outcome,
    });
  } catch {
    /* service key not configured or write failed: never block or leak */
  }
}
