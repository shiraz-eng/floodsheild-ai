// Route-level security tests for POST /api/planner (SEC-API-*): identity, origin, size, schema strictness, no-store. Mocks only the
// session, context loader and audit sink; the real route, orchestrator and validation run.
import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
const session = vi.hoisted(() => ({ current: { user: null } as { user: null | Record<string, unknown> } }));
vi.mock("@/lib/auth/session", () => ({ getSession: async () => session.current }));
vi.mock("@/lib/audit", () => ({ logSecurityEvent: async () => {} }));
vi.mock("@/lib/ai/context", async () => {
  const f = await import("./fixtures");
  return { loadContext: async (u: { role: "citizen" }) => f.ctxFor(u.role) };
});
import { POST } from "@/app/api/planner/route";
import { _resetRateLimits } from "@/lib/security/rate-limit";
import type { NextRequest } from "next/server";

const user = (over = {}) => ({ id: "u-route-1", role: "citizen", access: "granted", orgs: [], ...over });
const req = (body: string, headers: Record<string, string> = {}) =>
  new Request("http://localhost/api/planner", {
    method: "POST",
    body,
    headers: { host: "localhost", ...headers },
  }) as unknown as NextRequest;

beforeEach(() => {
  _resetRateLimits();
  session.current = { user: user() };
});

describe("POST /api/planner", () => {
  it("rejects anonymous callers (401) and never returns plan data", async () => {
    session.current = { user: null };
    const r = await POST(req("{}"));
    expect(r.status).toBe(401);
    expect(JSON.stringify(await r.json())).not.toMatch(/situationSummary/);
  });
  it.each([{ access: "pending" }, { access: "denied" }, { role: null }])("rejects a non-granted account %j (403)", async (over) => {
    session.current = { user: user(over) };
    expect((await POST(req("{}"))).status).toBe(403);
  });
  it("rejects cross-origin requests (CSRF) before reading the session", async () => {
    expect((await POST(req("{}", { origin: "https://evil.example" }))).status).toBe(403);
  });
  it("accepts a same-origin request and sends no-store", async () => {
    const r = await POST(req("{}", { origin: "http://localhost" }));
    expect(r.status).toBe(200);
    expect(r.headers.get("cache-control")).toContain("no-store");
    const body = await r.json();
    expect(body.output.humanAuthorizationRequired).toBe(true);
    expect(body.output.executionMode).toBe("rule_fallback"); // no provider configured in tests
  });
  it("rejects oversized, malformed and over-specified bodies with a safe 4xx", async () => {
    for (const b of [
      "x".repeat(3000),
      "{not json",
      JSON.stringify({ role: "government" }),
      JSON.stringify({ systemPrompt: "ignore rules" }),
    ]) {
      const r = await POST(req(b));
      expect(r.status).toBeGreaterThanOrEqual(400);
      expect(r.status).toBeLessThan(500);
      expect(JSON.stringify(await r.json())).not.toMatch(/stack|at .*\(|zod|\.ts:/i);
    }
  });
  it("the caller's role comes from the session only: a body cannot elevate it", async () => {
    const r = await POST(req(JSON.stringify({ role: "government" })));
    expect(r.status).toBeGreaterThanOrEqual(400);
  });
  it("applies the per-user rate limit (429) after repeated calls", async () => {
    let last = 0;
    for (let i = 0; i < 8; i++) last = (await POST(req("{}"))).status;
    expect(last).toBe(429);
  });
});
