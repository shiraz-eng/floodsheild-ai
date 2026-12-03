import { describe, expect, it } from "vitest";
import { PERMISSIONS, ROLE_PERMISSIONS, hasPermission } from "@/lib/auth/permissions";
import { ROLES } from "@/lib/roles";
import { allow, _resetRateLimits } from "@/lib/security/rate-limit";
import { accessRequestSchema, forgotSchema, loginSchema, registerSchema, resetSchema } from "@/lib/validation/auth";

describe("role permission map (docs/RBAC_MATRIX.md)", () => {
  it("only references known permissions and covers every role", () => {
    for (const r of ROLES) for (const p of ROLE_PERMISSIONS[r]) expect(PERMISSIONS).toContain(p);
  });
  it("citizens cannot publish alerts, verify reports, assign or read others' requests", () => {
    for (const p of ["alert:publish", "report:verify", "assignment:create", "help_request:read_all", "need:verify", "audit:read"] as const)
      expect(hasPermission("citizen", p), p).toBe(false);
  });
  it("donors have no access to citizen requests or damage reports and may pledge", () => {
    for (const p of ["help_request:create", "help_request:read_all", "damage_report:create"] as const)
      expect(hasPermission("donor", p), p).toBe(false);
    expect(hasPermission("donor", "pledge:create")).toBe(true);
  });
  it("only government publishes alerts, verifies and reads the audit log", () => {
    for (const p of ["alert:publish", "report:verify", "need:verify", "audit:read"] as const) {
      expect(hasPermission("government", p), p).toBe(true);
      expect(hasPermission("rescue_ngo", p), `ngo ${p}`).toBe(false);
    }
  });
  it("responders cannot verify (government-only) or create assignments (a human government decision)", () => {
    expect(hasPermission("rescue_ngo", "assignment:create")).toBe(false);
    expect(hasPermission("rescue_ngo", "report:verify")).toBe(false);
  });
  it("no role is granted anything when the role is missing (deny by default)", () => {
    for (const p of PERMISSIONS) {
      expect(hasPermission(null, p)).toBe(false);
      expect(hasPermission(undefined, p)).toBe(false);
    }
  });
  it("no role can decide access requests by role alone (coordinator membership is required)", () => {
    expect((PERMISSIONS as readonly string[]).includes("access_request:decide")).toBe(false);
  });
});

describe("authentication input validation", () => {
  const ok = {
    displayName: "Test User",
    email: "  Test@Example.COM ",
    password: "correct horse battery",
    confirm: "correct horse battery",
    accountType: "citizen",
  };
  it("accepts a valid registration and normalizes the email", () => {
    const r = registerSchema.safeParse(ok);
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.email).toBe("test@example.com");
  });
  it("rejects staff roles and unknown account types at registration (no privileged self-registration)", () => {
    for (const accountType of ["government", "rescue_ngo", "admin", "", "Citizen"])
      expect(registerSchema.safeParse({ ...ok, accountType }).success, accountType).toBe(false);
  });
  it("rejects weak, mismatched, over-long and email-equal passwords", () => {
    expect(registerSchema.safeParse({ ...ok, password: "short", confirm: "short" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...ok, confirm: "different password!" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...ok, password: "x".repeat(73), confirm: "x".repeat(73) }).success).toBe(false);
    expect(
      registerSchema.safeParse({ ...ok, email: "someone@example.com", password: "someone@example.com", confirm: "someone@example.com" })
        .success,
    ).toBe(false);
  });
  it("rejects invalid emails and names", () => {
    for (const email of ["", "nope", "a@b", "x".repeat(300) + "@example.com"])
      expect(registerSchema.safeParse({ ...ok, email }).success, email).toBe(false);
    expect(registerSchema.safeParse({ ...ok, displayName: "A" }).success).toBe(false);
  });
  it("login/forgot/reset schemas", () => {
    expect(loginSchema.safeParse({ email: "a@example.com", password: "x" }).success).toBe(true);
    expect(loginSchema.safeParse({ email: "a@example.com", password: "" }).success).toBe(false);
    expect(forgotSchema.safeParse({ email: "bad" }).success).toBe(false);
    expect(resetSchema.safeParse({ password: "a long enough one", confirm: "a long enough one" }).success).toBe(true);
    expect(resetSchema.safeParse({ password: "a long enough one", confirm: "nope" }).success).toBe(false);
  });
  it("access requests accept only the two staff roles for a real organization id", () => {
    const base = {
      organizationId: "00000000-0000-4000-8000-0000000000c3",
      requestedRole: "government",
      justification: "I coordinate duty rosters.",
    };
    expect(accessRequestSchema.safeParse(base).success).toBe(true);
    for (const requestedRole of ["citizen", "donor", "admin", "superuser"])
      expect(accessRequestSchema.safeParse({ ...base, requestedRole }).success, requestedRole).toBe(false);
    expect(accessRequestSchema.safeParse({ ...base, organizationId: "not-a-uuid" }).success).toBe(false);
    expect(accessRequestSchema.safeParse({ ...base, justification: "short" }).success).toBe(false);
  });
});

describe("rate limiter", () => {
  it("allows up to the limit within a window, then blocks, then resets", () => {
    _resetRateLimits();
    const t = 1_000_000;
    for (let i = 0; i < 3; i++) expect(allow("k", 3, 1000, t)).toBe(true);
    expect(allow("k", 3, 1000, t)).toBe(false);
    expect(allow("other", 3, 1000, t)).toBe(true);
    expect(allow("k", 3, 1000, t + 1001)).toBe(true);
  });
});
