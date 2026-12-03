import "server-only";
import { cache } from "react";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/config/env";
import { createClient } from "@/lib/supabase/server";
import { ROLES, type Role } from "@/lib/roles";

export const ACCOUNT_STATUSES = ["pending", "approved", "rejected", "suspended", "revoked"] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];
export type AccessState = "granted" | "pending" | "denied";
/** Why access is not granted (shown on the access-denied page; never includes internal detail). */
export type DenyReason = "rejected" | "suspended" | "revoked" | "no_membership" | "no_profile" | "wrong_portal";

export interface OrgContext {
  id: string;
  name: string | null;
  kind: string | null;
  orgRole: "member" | "coordinator";
  status: "active" | "suspended" | "revoked";
}

export interface SessionUser {
  id: string;
  email: string | null;
  displayName: string;
  storedRole: Role;
  accountStatus: AccountStatus;
  access: AccessState;
  /** Effective role: set ONLY when access is granted. Authorization decisions use this, never client state or metadata. */
  role: Role | null;
  denyReason?: DenyReason;
  orgs: OrgContext[];
  /** Active coordinator of at least one organization (may decide access requests within the rules enforced by the database). */
  isCoordinator: boolean;
}

export type Session = { user: SessionUser } | { user: null };
export type GrantedSession = { user: SessionUser & { access: "granted"; role: Role } };

const profileRow = z.object({ role: z.enum(ROLES), display_name: z.string(), account_status: z.enum(ACCOUNT_STATUSES) });
const membershipRow = z.object({
  organization_id: z.string(),
  org_role: z.enum(["member", "coordinator"]),
  status: z.enum(["active", "suspended", "revoked"]),
  organizations: z.object({ name: z.string(), kind: z.string() }).nullable().optional(),
});

/**
 * Server-side identity + authorization state for the current request. Uses `auth.getUser()` (validated against the Auth
 * server, not the unverified cookie) and reads role/status/memberships from the database; `user_metadata` is never used.
 * Memoized per request. Never cache this result across requests or users.
 */
export const getSession = cache(async (): Promise<Session> => {
  if (!isSupabaseConfigured()) return { user: null };
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { user: null };

  const { data: p } = await supabase.from("profiles").select("role, display_name, account_status").eq("id", auth.user.id).maybeSingle();
  const parsed = profileRow.safeParse(p);
  const base = { id: auth.user.id, email: auth.user.email ?? null, orgs: [] as OrgContext[], isCoordinator: false };
  if (!parsed.success) {
    // Profile missing/unreadable: authenticated but not authorized for anything.
    return {
      user: {
        ...base,
        displayName: auth.user.email ?? "Account",
        storedRole: "citizen",
        accountStatus: "pending",
        access: "pending",
        role: null,
        denyReason: "no_profile",
      },
    };
  }

  const { data: m } = await supabase
    .from("memberships")
    .select("organization_id, org_role, status, organizations(name, kind)")
    .eq("profile_id", auth.user.id);
  const orgs: OrgContext[] = (Array.isArray(m) ? m : []).flatMap((row) => {
    const r = membershipRow.safeParse({
      ...row,
      organizations: Array.isArray(row.organizations) ? (row.organizations[0] ?? null) : row.organizations,
    });
    return r.success
      ? [
          {
            id: r.data.organization_id,
            name: r.data.organizations?.name ?? null,
            kind: r.data.organizations?.kind ?? null,
            orgRole: r.data.org_role,
            status: r.data.status,
          },
        ]
      : [];
  });
  const activeOrgs = orgs.filter((o) => o.status === "active");
  const { role: storedRole, display_name: displayName, account_status: accountStatus } = parsed.data;

  let access: AccessState = "denied";
  let denyReason: DenyReason | undefined;
  if (accountStatus === "approved") {
    const staff = storedRole === "government" || storedRole === "rescue_ngo";
    if (staff && activeOrgs.length === 0) denyReason = "no_membership";
    else access = "granted";
  } else if (accountStatus === "pending") access = "pending";
  else denyReason = accountStatus;

  return {
    user: {
      ...base,
      displayName,
      storedRole,
      accountStatus,
      access,
      denyReason,
      role: access === "granted" ? storedRole : null,
      orgs,
      isCoordinator: access === "granted" && storedRole === "government" && activeOrgs.some((o) => o.orgRole === "coordinator"),
    },
  };
});
