import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({})); // the real package throws outside a React Server context

const load = async () => {
  vi.resetModules();
  return {
    env: await import("@/lib/config/env"),
    server: await import("@/lib/config/server-env"),
    services: await import("@/services"),
    errors: await import("@/lib/errors"),
  };
};

beforeEach(() => vi.unstubAllEnvs());
afterEach(() => vi.unstubAllEnvs());

describe("demo mode flag", () => {
  it("is ON only when NEXT_PUBLIC_DEMO_MODE is exactly 'true'", async () => {
    for (const [v, expected] of [
      ["true", true],
      ["TRUE", false],
      ["1", false],
      ["false", false],
      ["", false],
    ] as const) {
      vi.stubEnv("NEXT_PUBLIC_DEMO_MODE", v);
      expect((await load()).env.isDemoMode(), v).toBe(expected);
    }
  });
  it("is OFF when unset (explicit opt-in)", async () => {
    vi.stubEnv("NEXT_PUBLIC_DEMO_MODE", "");
    expect((await load()).env.isDemoMode()).toBe(false);
  });
  it("isSupabaseConfigured requires both URL and publishable key", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://x.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    expect((await load()).env.isSupabaseConfigured()).toBe(false);
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "sb_publishable_x");
    expect((await load()).env.isSupabaseConfigured()).toBe(true);
  });
});

describe("server env validation", () => {
  it("works with no secrets set (demo mode / builds) and defaults the AI provider to rules", async () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    vi.stubEnv("GEMINI_API_KEY", "");
    vi.stubEnv("AI_PROVIDER", "");
    const { server } = await load();
    expect(server.serverEnv()).toEqual({ AI_PROVIDER: "rules" });
  });
  it("rejects an invalid provider, naming the variable but never its value", async () => {
    vi.stubEnv("AI_PROVIDER", "openai-secret-value");
    const { server } = await load();
    expect(() => server.serverEnv()).toThrow(/AI_PROVIDER/);
    try {
      server.serverEnv();
    } catch (e) {
      expect(String(e)).not.toContain("openai-secret-value");
    }
  });
});

describe("service selection", () => {
  it("returns the demo adapter in demo mode and serves only verified shelters to the public", async () => {
    vi.stubEnv("NEXT_PUBLIC_DEMO_MODE", "true");
    const { services } = await load();
    const s = services.getServices();
    expect(s.mode).toBe("demo");
    const pub = await s.shelters.list("public");
    expect(pub.length).toBeGreaterThan(0);
    expect(pub.every((x) => x.verification === "verified")).toBe(true);
    expect((await s.shelters.list("staff")).length).toBeGreaterThan(pub.length);
    expect((await s.alerts.listPublished()).every((a) => a.status !== "draft")).toBe(true);
    expect(await s.alerts.get("AL-104")).toBeNull(); // draft is not public
    expect((await s.needs.list({ verifiedOnly: true })).every((n) => n.verification === "verified")).toBe(true);
  });
  it("returns the production adapter otherwise, and it fails loudly instead of returning fake data", async () => {
    vi.stubEnv("NEXT_PUBLIC_DEMO_MODE", "");
    const { services, errors } = await load();
    const s = services.getServices();
    expect(s.mode).toBe("production");
    expect(() => s.shelters.list("public")).toThrow(errors.AppError);
    expect(() => s.requests.listAll()).toThrow(/Phase 6/);
  });
});
