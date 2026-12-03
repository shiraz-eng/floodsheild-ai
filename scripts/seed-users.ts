// Creates / resets / removes the 4 simulated demo accounts (one per role) in the configured Supabase project.
//   pnpm seed:users            create or reset the demo accounts (idempotent)
//   pnpm seed:users --remove   delete the demo accounts (profiles and memberships cascade)
// Needs NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and DEMO_PASSWORD in .env.local. Requires migrations 0001-0008.
// No credentials are stored in the repo. Run only against a DEV/demo project holding synthetic data.
// Privileged roles are written here with the service role (the only non-approval path): a government COORDINATOR (the first
// approver, needed to bootstrap the approval workflow), a government-agency membership, and a responder membership.
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const password = process.env.DEMO_PASSWORD;
const remove = process.argv.includes("--remove");
if (!url || !key || (!remove && !password)) {
  const missing = [
    ["NEXT_PUBLIC_SUPABASE_URL", url],
    ["SUPABASE_SERVICE_ROLE_KEY", key],
    ["DEMO_PASSWORD", remove ? "n/a" : password],
  ]
    .filter(([, v]) => !v)
    .map(([n]) => n);
  console.error(`Missing in .env.local: ${missing.join(", ")}`);
  process.exit(1);
}

const ORG = { rescue: "00000000-0000-4000-8000-0000000000c1", agency: "00000000-0000-4000-8000-0000000000c3" };
const DEMO = [
  { email: "citizen@demo.floodshield.test", role: "citizen", name: "Demo Citizen (simulated)" },
  {
    email: "government@demo.floodshield.test",
    role: "government",
    name: "Demo Government Coordinator (simulated)",
    org: ORG.agency,
    orgRole: "coordinator",
  },
  { email: "ngo@demo.floodshield.test", role: "rescue_ngo", name: "Demo Rescue/NGO (simulated)", org: ORG.rescue, orgRole: "member" },
  { email: "donor@demo.floodshield.test", role: "donor", name: "Demo Donor (simulated)" },
] as const;

// Safe diagnostics: describes the key's shape without printing it.
function describeKey(k: string, u: string): string {
  const refFromUrl = new URL(u).hostname.split(".")[0];
  if (k.startsWith("sb_secret_")) return "secret key (sb_secret_...)";
  if (k.startsWith("sb_publishable_")) return "PUBLISHABLE key - wrong key, need the secret key";
  const parts = k.split(".");
  if (parts.length === 3) {
    try {
      const p = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")) as { role?: string; ref?: string };
      return `JWT role=${p.role} ref-matches-url=${p.ref === refFromUrl} signature-shape-ok=${/^[A-Za-z0-9_-]{43}$/.test(parts[2])}`;
    } catch {
      return "JWT-like but payload unreadable (truncated or corrupted?)";
    }
  }
  return `unrecognized format, length ${k.length}${k !== k.trim() ? ", has leading/trailing whitespace" : ""}`;
}
console.log(`Using key: ${describeKey(key, url)}`);

const admin = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });

if (!remove) {
  const probe = await admin.from("profiles").select("account_status").limit(1);
  if (probe.error) {
    console.error("The database does not have the Phase 6 columns yet. Apply migrations 0007 and 0008 first (see docs/AUTHENTICATION.md).");
    process.exit(1);
  }
}

for (const d of DEMO) {
  const list = await admin.auth.admin.listUsers({ perPage: 200 });
  let user = list.data.users.find((u) => u.email === d.email);
  if (remove) {
    if (user) {
      const del = await admin.auth.admin.deleteUser(user.id);
      if (del.error) throw del.error;
    }
    console.log(`${user ? "removed" : "absent "} ${d.role}: ${d.email}`);
    continue;
  }
  if (!user) {
    // The signup trigger creates the profile as an approved citizen; privileges are added below (service role only).
    const created = await admin.auth.admin.createUser({
      email: d.email,
      password: password!,
      email_confirm: true,
      user_metadata: { display_name: d.name },
    });
    if (created.error) throw created.error;
    user = created.data.user;
  } else {
    const upd = await admin.auth.admin.updateUserById(user.id, { password: password! }); // reset
    if (upd.error) throw upd.error;
  }
  const privileged = d.role === "government" || d.role === "rescue_ngo";
  const { error } = await admin.from("profiles").upsert({
    id: user.id,
    role: d.role,
    display_name: d.name,
    account_status: "approved",
    status_reason: null,
    role_granted_at: privileged ? new Date().toISOString() : null,
  });
  if (error) throw error;
  if ("org" in d) {
    const m = await admin.from("memberships").upsert({
      profile_id: user.id,
      organization_id: d.org,
      org_role: d.orgRole,
      status: "active",
      approved_at: new Date().toISOString(),
    });
    if (m.error) throw m.error;
  }
  console.log(`ok ${d.role}: ${d.email}`);
}
