// Adds a small, coherent SIMULATED scenario on top of supabase/seed.sql + `pnpm seed:users` (Riverbend Flood Scenario):
// quantities for the verified need, one published official alert, one citizen help request. Idempotent (fixed keys).
//   pnpm seed:scenario
// Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local and migrations 0001-0009. DEV/demo project only.
// Writes with the service role, so it bypasses RLS: run only against a project holding synthetic data. All rows keep simulated=true.
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}
const sb = createClient(url, key, { auth: { persistSession: false } });
const INCIDENT = "00000000-0000-4000-8000-000000000001";
const ALERT_TITLE = "SIMULATED: River level rising in Zone A";
const REQUEST_KEY = "seed-scenario-help-1";

async function userId(email: string) {
  const list = await sb.auth.admin.listUsers({ perPage: 200 });
  const u = list.data.users.find((x) => x.email === email);
  if (!u) throw new Error(`Run pnpm seed:users first (missing ${email})`);
  return u.id;
}

async function main() {
  const gov = await userId("government@demo.floodshield.test");
  const citizen = await userId("citizen@demo.floodshield.test");

  const needs = await sb
    .from("needs")
    .update({ quantity_required: 100, quantity_unit: "cases" })
    .eq("verification_status", "verified")
    .is("quantity_required", null);
  if (needs.error) throw needs.error;

  const hasAlert = await sb.from("alerts").select("id").eq("title", ALERT_TITLE).maybeSingle();
  if (!hasAlert.data) {
    const a = await sb.from("alerts").insert({
      incident_id: INCIDENT,
      title: ALERT_TITLE,
      body: "Simulated scenario data: move valuables upstairs and follow official guidance.",
      location: "Zone A (simulated)",
      source: "Simulated Flood Authority",
      severity: "warning",
      created_by: gov,
      status: "published",
      verification_status: "verified",
      published_at: new Date().toISOString(),
      verified_by: gov,
      verified_at: new Date().toISOString(),
    });
    if (a.error) throw a.error;
  }

  const hasReq = await sb.from("help_requests").select("id").eq("requester_id", citizen).eq("idempotency_key", REQUEST_KEY).maybeSingle();
  if (!hasReq.data) {
    const r = await sb.from("help_requests").insert({
      incident_id: INCIDENT,
      requester_id: citizen,
      idempotency_key: REQUEST_KEY,
      category: "Supplies (water, food)",
      people_count: 3,
      location_text: "Simulated address, Zone A",
      description: "Simulated request: water has entered the ground floor, need drinking water.",
    });
    if (r.error) throw r.error;
  }
  console.log("Scenario seed complete (simulated data).");
}
main().catch((e) => {
  console.error("Seed failed:", e instanceof Error ? e.message : "unknown error");
  process.exit(1);
});
