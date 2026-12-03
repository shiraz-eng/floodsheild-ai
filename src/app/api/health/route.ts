import { isDemoMode } from "@/lib/config/env";
import type { HealthResponse } from "@/types/api";

/** Smoke-check endpoint (docs/API_CONTRACTS.md). Returns no data and requires no secrets. */
export function GET() {
  const body: HealthResponse = { ok: true, simulated: true, mode: isDemoMode() ? "demo" : "production" };
  return Response.json(body, { headers: { "Cache-Control": "no-store" } });
}
