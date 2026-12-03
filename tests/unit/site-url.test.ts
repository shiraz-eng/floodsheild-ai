import { afterEach, describe, expect, it, vi } from "vitest";

// siteUrl() builds the base of emailed auth links. It is read from env at module load, so each case re-imports the module.
async function siteUrlWith(env: Record<string, string>) {
  vi.resetModules();
  for (const k of ["NEXT_PUBLIC_SITE_URL", "VERCEL_PROJECT_PRODUCTION_URL"]) vi.stubEnv(k, "");
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
  return (await import("@/lib/config/env")).siteUrl();
}

describe("siteUrl", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("uses NEXT_PUBLIC_SITE_URL when it is https", async () => {
    expect(await siteUrlWith({ NODE_ENV: "production", NEXT_PUBLIC_SITE_URL: "https://floodshield.example.com/path" })).toBe(
      "https://floodshield.example.com",
    );
  });

  it("is null in production when nothing is configured", async () => {
    expect(await siteUrlWith({ NODE_ENV: "production" })).toBeNull();
  });

  it("falls back to the Vercel production domain, but an explicit value wins", async () => {
    expect(await siteUrlWith({ NODE_ENV: "production", VERCEL_PROJECT_PRODUCTION_URL: "floodshield.vercel.app" })).toBe(
      "https://floodshield.vercel.app",
    );
    expect(
      await siteUrlWith({
        NODE_ENV: "production",
        NEXT_PUBLIC_SITE_URL: "https://custom.example.com",
        VERCEL_PROJECT_PRODUCTION_URL: "floodshield.vercel.app",
      }),
    ).toBe("https://custom.example.com");
  });

  it("falls back to localhost only outside production", async () => {
    expect(await siteUrlWith({ NODE_ENV: "development" })).toBe("http://localhost:3000");
  });

  it("rejects plain http on a non-local host and accepts http on localhost", async () => {
    expect(await siteUrlWith({ NODE_ENV: "production", NEXT_PUBLIC_SITE_URL: "http://example.com" })).toBeNull();
    expect(await siteUrlWith({ NODE_ENV: "production", NEXT_PUBLIC_SITE_URL: "http://localhost:3000" })).toBe("http://localhost:3000");
  });
});
