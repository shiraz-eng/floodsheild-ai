import "server-only";
import { redirect } from "next/navigation";
import { logSecurityEvent } from "@/lib/audit";
import { AppError } from "@/lib/errors";
import { hasPermission, type Permission } from "@/lib/auth/permissions";
import { getSession, type DenyReason, type GrantedSession } from "@/lib/auth/session";
import { PORTAL_INFO, type Portal } from "@/lib/routes";

// Deny by default. These helpers are the ONLY places that turn a session into an allow decision. Call them in server
// components/layouts (redirecting variants), server actions and route handlers (throwing variants), and service operations.
// They re-read the session from the server every time, so a revoked/suspended user is refused on the next request.

const deniedUrl = (reason: DenyReason, portal?: Portal) => `/account/denied?reason=${reason}${portal ? `&portal=${portal}` : ""}`;

/** For pages/layouts: requires a granted session whose role matches the portal; otherwise redirects (never renders data). */
export async function requirePortalAccess(portal: Portal): Promise<GrantedSession> {
  const s = await getSession();
  if (!s.user) redirect(`/login?next=${encodeURIComponent(`/${portal}`)}`);
  const u = s.user;
  if (u.access === "pending") redirect("/account/pending");
  if (u.access === "denied") redirect(deniedUrl(u.denyReason ?? "no_profile"));
  if (u.role !== PORTAL_INFO[portal].role) redirect(deniedUrl("wrong_portal", portal));
  return { user: { ...u, access: "granted", role: u.role } };
}

/** For account pages: requires any signed-in user (any status). */
export async function requireSignedIn() {
  const s = await getSession();
  if (!s.user) redirect("/login");
  return s.user;
}

/** For server actions / handlers: requires a granted session or throws. */
export async function requireActionSession(action: string): Promise<GrantedSession> {
  const s = await getSession();
  if (!s.user) throw new AppError("UNAUTHENTICATED", "Please sign in to continue.");
  const u = s.user;
  if (u.access !== "granted" || !u.role) {
    await logSecurityEvent({ actorId: u.id, action: `authz.denied:${action}`, entityType: "session", outcome: "denied" });
    throw new AppError("FORBIDDEN", "Your account does not have access to this action.");
  }
  return { user: { ...u, access: "granted", role: u.role } };
}

export async function assertPermission(s: GrantedSession, p: Permission, action: string = p): Promise<void> {
  if (!hasPermission(s.user.role, p)) {
    await logSecurityEvent({ actorId: s.user.id, action: `authz.denied:${action}`, entityType: "permission", outcome: "denied" });
    throw new AppError("FORBIDDEN", "You do not have permission to do that.");
  }
}

/** Active membership of the organization is required (government and responders are organization-scoped). */
export async function assertOrgMember(s: GrantedSession, orgId: string, action = "org"): Promise<void> {
  if (!s.user.orgs.some((o) => o.id === orgId && o.status === "active")) {
    await logSecurityEvent({
      actorId: s.user.id,
      action: `authz.denied:${action}`,
      entityType: "organization",
      entityId: orgId,
      organizationId: orgId,
      outcome: "denied",
    });
    throw new AppError("FORBIDDEN", "You do not have access to that organization.");
  }
}

export function assertOwner(s: GrantedSession, ownerId: string): void {
  if (s.user.id !== ownerId) throw new AppError("FORBIDDEN", "You do not have access to that record.");
}
