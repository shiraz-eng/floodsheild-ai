// Role -> permission map derived from docs/RBAC_MATRIX.md. This is the application-layer second check; Row Level Security in
// Postgres is the authoritative one. A role is only effective for an approved account (and, for staff, an active membership).
import type { Role } from "@/lib/roles";

export const PERMISSIONS = [
  "alert:read",
  "alert:publish",
  "shelter:read_verified",
  "shelter:read_all",
  "shelter:update_capacity",
  "help_request:create",
  "help_request:read_own",
  "help_request:read_all",
  "help_request:review",
  "report:verify",
  "assignment:create",
  "assignment:update",
  "damage_report:create",
  "need:read_verified",
  "need:create",
  "need:verify",
  "pledge:create",
  "pledge:read_own",
  "planner:run",
  "audit:read",
  "access_request:create",
] as const;
// Deciding access requests is NOT a role permission: it needs an active government coordinator membership (session.isCoordinator),
// and the database re-checks organization scope in approve_access_request / reject_access_request.
export type Permission = (typeof PERMISSIONS)[number];

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  citizen: [
    "alert:read",
    "shelter:read_verified",
    "help_request:create",
    "help_request:read_own",
    "damage_report:create",
    "need:read_verified",
    "planner:run",
    "access_request:create",
  ],
  donor: [
    "alert:read",
    "shelter:read_verified",
    "need:read_verified",
    "pledge:create",
    "pledge:read_own",
    "planner:run",
    "access_request:create",
  ],
  rescue_ngo: [
    "alert:read",
    "shelter:read_all",
    "shelter:update_capacity",
    "assignment:update",
    "damage_report:create",
    "need:create",
    "need:read_verified",
    "planner:run",
  ],
  government: [
    "alert:read",
    "alert:publish",
    "shelter:read_all",
    "help_request:read_all",
    "help_request:review",
    "report:verify",
    "assignment:create",
    "assignment:update",
    "need:read_verified",
    "need:verify",
    "planner:run",
    "audit:read",
  ],
};

export const hasPermission = (role: Role | null | undefined, p: Permission): boolean => (role ? ROLE_PERMISSIONS[role].includes(p) : false);
