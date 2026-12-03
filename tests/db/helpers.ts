// Shared PGlite harness: applies ALL migrations in order, then the simulated seed. Synthetic data only.
// Privileges mimic Supabase: tables created in `public` are granted to authenticated (RLS + migrations then restrict them).
import { PGlite } from "@electric-sql/pglite";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

export const U = {
  citizen: "11111111-1111-4111-8111-111111111111",
  citizen2: "11111111-1111-4111-8111-222222222222",
  gov: "22222222-2222-4222-8222-222222222222", // government coordinator of ORG_G
  gov2: "22222222-2222-4222-8222-333333333333", // government member (not coordinator) of ORG_G
  gov3: "22222222-2222-4222-8222-444444444444", // government coordinator of ORG_H (a different agency)
  ngo: "33333333-3333-4333-8333-333333333333", // member of ORG_A
  ngo2: "33333333-3333-4333-8333-444444444444", // member of ORG_B
  donor: "44444444-4444-4444-8444-444444444444",
  donor2: "44444444-4444-4444-8444-555555555555",
  applicant: "55555555-5555-4555-8555-555555555555", // fresh self-registered citizen, no records
  applicant2: "55555555-5555-4555-8555-666666666666",
};
export const INC = "00000000-0000-4000-8000-000000000001";
export const SH_V = "00000000-0000-4000-8000-0000000000a1";
export const SH_U = "00000000-0000-4000-8000-0000000000a2";
export const N_V = "00000000-0000-4000-8000-0000000000b1";
export const N_U = "00000000-0000-4000-8000-0000000000b2";
export const ORG_A = "00000000-0000-4000-8000-0000000000c1"; // rescue team
export const ORG_B = "00000000-0000-4000-8000-0000000000c2"; // ngo
export const ORG_G = "00000000-0000-4000-8000-0000000000c3"; // government agency
export const ORG_H = "00000000-0000-4000-8000-0000000000c4"; // second government agency (test only)
export const AREA_N = "00000000-0000-4000-8000-0000000000d1";
export const AREA_E = "00000000-0000-4000-8000-0000000000d2";

const root = path.join(import.meta.dirname, "../../supabase");

export async function makeDb() {
  const db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb not null default '{}'::jsonb);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema public, auth to authenticated;
    grant usage on schema public to anon;
    grant execute on function auth.uid() to authenticated, anon;
    alter default privileges in schema public grant all on tables to authenticated, anon;
  `);
  for (const f of readdirSync(path.join(root, "migrations"))
    .filter((x) => x.endsWith(".sql"))
    .sort()) {
    await db.exec(readFileSync(path.join(root, "migrations", f), "utf8"));
  }

  /** Simulates Supabase Auth creating a user: the signup trigger creates the (citizen) profile. */
  const signUp = (id: string, email: string, meta: object = {}) =>
    db.exec(`insert into auth.users (id, email, raw_user_meta_data) values ('${id}','${email}','${JSON.stringify(meta)}'::jsonb)`);

  await db.exec(readFileSync(path.join(root, "seed.sql"), "utf8").replace(/^/, "")); // organizations/areas/incident (no users yet)
  await db.exec(`insert into public.organizations (id, name, kind) values ('${ORG_H}','Other Agency (sim)','government_agency')`);

  for (const [k, id] of Object.entries(U)) await signUp(id, `${k}@demo.floodshield.test`);
  // Privileged roles are set the way the service role / approval functions would (role_granted_at is required by a CHECK).
  const grant = (id: string, role: string, name: string) =>
    `update public.profiles set role='${role}', role_granted_at=now(), display_name='${name}' where id='${id}'`;
  await db.exec(`
    update public.profiles set display_name='Citizen A (sim)' where id='${U.citizen}';
    update public.profiles set display_name='Citizen B (sim)' where id='${U.citizen2}';
    ${grant(U.gov, "government", "Gov (sim)")}; ${grant(U.gov2, "government", "Gov 2 (sim)")}; ${grant(U.gov3, "government", "Gov 3 (sim)")};
    ${grant(U.ngo, "rescue_ngo", "NGO A (sim)")}; ${grant(U.ngo2, "rescue_ngo", "NGO B (sim)")};
    update public.profiles set role='donor', display_name='Donor (sim)' where id='${U.donor}';
    update public.profiles set role='donor', display_name='Donor 2 (sim)' where id='${U.donor2}';
    insert into public.memberships (profile_id, organization_id, org_role) values
     ('${U.gov}','${ORG_G}','coordinator'),('${U.gov2}','${ORG_G}','member'),('${U.gov3}','${ORG_H}','coordinator'),
     ('${U.ngo}','${ORG_A}','member'),('${U.ngo2}','${ORG_B}','member');
    insert into public.alerts (incident_id,title,body,location,source,status,verification_status,published_at) values
     ('${INC}','Published alert (sim)','b','Zone North (sim)','Sim Gov Agency','published','verified',now()),
     ('${INC}','Draft alert (sim)','b','Zone North (sim)','Sim Gov Agency','draft','unverified',null);
    insert into public.help_requests (incident_id,requester_id,idempotency_key,description,contact_info) values
     ('${INC}','${U.citizen}','k1','Need help A','sim-contact-A'),
     ('${INC}','${U.citizen2}','k2','Need help B','sim-contact-B');
    insert into public.damage_reports (incident_id,reporter_id,idempotency_key,category,description,location) values
     ('${INC}','${U.citizen}','d1','road','Road damage','Zone East (sim)');`);

  /** Run fn as an authenticated end user (or role 'anon'). Resets afterwards. */
  async function as<T>(user: string | "anon", fn: () => Promise<T>): Promise<T> {
    const role = user === "anon" ? "anon" : "authenticated";
    const sub = user === "anon" ? "" : user;
    await db.exec(`set role ${role}; select set_config('request.jwt.claim.sub','${sub}',false);`);
    try {
      return await fn();
    } finally {
      await db.exec(`reset role; select set_config('request.jwt.claim.sub','',false);`);
    }
  }
  const count = async (sql: string) => (await db.query<{ n: string }>(`select count(*)::text n from ${sql}`)).rows[0].n;
  const affected = async (sql: string) => (await db.query(sql)).affectedRows ?? 0;
  return { db, as, count, affected, signUp };
}
