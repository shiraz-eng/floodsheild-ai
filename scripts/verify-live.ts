// Live smoke check against the configured Supabase DEV project: signs in as each demo role with the
// publishable key (RLS applies) and prints visible row counts. Read-only. Never prints credentials.
// Usage: pnpm verify:live   (needs NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, DEMO_PASSWORD)
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const password = process.env.DEMO_PASSWORD;
if (!url || !anon || !password) {
  const missing = [
    ["NEXT_PUBLIC_SUPABASE_URL", url],
    ["NEXT_PUBLIC_SUPABASE_ANON_KEY", anon],
    ["DEMO_PASSWORD", password],
  ]
    .filter(([, v]) => !v)
    .map(([n]) => n);
  console.error(`Missing in .env.local: ${missing.join(", ")}`);
  process.exit(1);
}

const TABLES = ["incidents", "shelters", "needs", "help_requests", "organizations", "memberships", "audit_events"] as const;
const ACCOUNTS = ["citizen", "government", "ngo", "donor"] as const;

const anonClient = createClient(url, anon, { auth: { persistSession: false } });
const anonRead = await anonClient.from("shelters").select("id");
console.log(`anon (no sign-in) shelters: ${anonRead.error ? "denied (" + anonRead.error.code + ")" : anonRead.data.length + " rows"}`);

for (const a of ACCOUNTS) {
  const c = createClient(url, anon, { auth: { persistSession: false } });
  const s = await c.auth.signInWithPassword({ email: `${a}@demo.floodshield.test`, password });
  if (s.error) {
    console.log(`${a}: sign-in FAILED (${s.error.message})`);
    continue;
  }
  const counts: string[] = [];
  for (const t of TABLES) {
    const r = await c.from(t).select("*", { count: "exact", head: true });
    counts.push(`${t}=${r.error ? "ERR" : r.count}`);
  }
  const role = await c.rpc("current_app_role");
  console.log(`${a} (role ${role.data}): ${counts.join(" ")}`);
}
