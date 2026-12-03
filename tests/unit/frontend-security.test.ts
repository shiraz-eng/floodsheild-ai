import { describe, expect, it, vi } from "vitest";
import { safeBannerText } from "@/features/live/shell";

vi.mock("@/lib/config/env", () => ({ isDemoMode: () => false }));

describe("error banner text from the URL (SEC-FE-02)", () => {
  it("is bounded and stripped of control, bidi and angle-bracket characters", () => {
    expect(safeBannerText("a".repeat(500)).length).toBe(160);
    expect(safeBannerText("x\u0000y‮z<b>")).toBe("xyzb");
    expect(safeBannerText("  Not allowed.  ")).toBe("Not allowed.");
  });
});

describe("security headers (SEC-FE-01)", () => {
  async function headersFor(env: string) {
    vi.resetModules();
    vi.stubEnv("NODE_ENV", env);
    const cfg = (await import("../../next.config")).default;
    const [rule] = await cfg.headers!();
    vi.unstubAllEnvs();
    return Object.fromEntries(rule.headers.map((h) => [h.key, h.value]));
  }
  it("production sends a restrictive CSP, HSTS and the baseline headers", async () => {
    const h = await headersFor("production");
    const csp = h["Content-Security-Policy"];
    for (const d of [
      "default-src 'self'",
      "frame-ancestors 'none'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "connect-src 'self'",
    ])
      expect(csp).toContain(d);
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).not.toContain("*"); // no wildcard
    expect(csp.match(/https?:\/\/[^\s;]+/g)).toEqual(["https://tile.openstreetmap.org"]); // the tile server is the ONLY external origin
    expect(h["Strict-Transport-Security"]).toMatch(/max-age=\d+/);
    expect(h["X-Content-Type-Options"]).toBe("nosniff");
    expect(h["X-Frame-Options"]).toBe("DENY");
    expect(h["Referrer-Policy"]).toBeTruthy();
    expect(h["Permissions-Policy"]).toContain("camera=()");
  });
});
