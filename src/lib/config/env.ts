// Client-safe configuration. Only NEXT_PUBLIC_* values may reach the browser (NFR-9).
// Server-only secrets live in ./server-env.ts and must never be imported from client code.
//
// Reading `process.env.NEXT_PUBLIC_*` must stay a literal property access so Next can inline it at build time.
const raw = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  demoMode: process.env.NEXT_PUBLIC_DEMO_MODE ?? "",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "",
};

/**
 * Base URL used in authentication email links (verification, password reset). Must be an allow-listed redirect URL in the
 * Supabase Auth settings. Order: NEXT_PUBLIC_SITE_URL, then the Vercel production domain (a Vercel system variable, never a
 * per-deployment URL), then localhost outside production. In production an unset/invalid value returns null.
 */
export function siteUrl(): string | null {
  const vercelProduction = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "";
  const candidate = raw.siteUrl || vercelProduction || (process.env.NODE_ENV !== "production" ? "http://localhost:3000" : "");
  try {
    const u = new URL(candidate);
    if (u.protocol !== "https:" && !(u.protocol === "http:" && u.hostname === "localhost")) return null;
    return u.origin;
  } catch {
    return null;
  }
}

export const publicEnv = {
  supabaseUrl: raw.supabaseUrl,
  supabaseAnonKey: raw.supabaseAnonKey,
};

export function isSupabaseConfigured(): boolean {
  return Boolean(raw.supabaseUrl && raw.supabaseAnonKey);
}

/**
 * Demo mode serves the synthetic scenario from the browser-side demo store.
 * It is ON only when NEXT_PUBLIC_DEMO_MODE is exactly "true" (explicit opt-in; absence means OFF).
 * It is NOT an authorization mechanism and never grants real permissions: with it OFF (real mode) portals require a real
 * session and role checks (src/lib/auth). Never enable it on a deployment that serves real data.
 */
export function isDemoMode(): boolean {
  return raw.demoMode === "true";
}
