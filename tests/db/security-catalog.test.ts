// Phase 11 database security regression: catalog-level invariants over ALL migrations (in-memory Postgres, no remote access).
// These complement the per-feature tests: they fail if a future migration adds a table without RLS, an unsafe SECURITY DEFINER
// function, an anon grant, or an open policy.
import { beforeAll, describe, expect, it } from "vitest";
import { makeDb } from "./helpers";

let h: Awaited<ReturnType<typeof makeDb>>;
beforeAll(async () => {
  h = await makeDb();
});
const rows = async <T>(sql: string) => (await h.db.query(sql)).rows as T[];

describe("database security invariants", () => {
  it("every public table has Row Level Security enabled", async () => {
    const r = await rows<{ relname: string }>(
      `select c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind in ('r','p') and not c.relrowsecurity`,
    );
    expect(r.map((x) => x.relname)).toEqual([]);
  });
  it("anon has no privileges on any public table", async () => {
    const r = await rows<{ relname: string }>(
      `select c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind in ('r','p','v')
        and (has_table_privilege('anon', c.oid, 'select') or has_table_privilege('anon', c.oid, 'insert') or has_table_privilege('anon', c.oid, 'update') or has_table_privilege('anon', c.oid, 'delete'))`,
    );
    expect(r.map((x) => x.relname)).toEqual([]);
  });
  it("anon cannot execute any public function", async () => {
    const r = await rows<{ proname: string }>(
      `select p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and has_function_privilege('anon', p.oid, 'execute')`,
    );
    expect(r.map((x) => x.proname)).toEqual([]);
  });
  it("every SECURITY DEFINER function pins its search_path", async () => {
    const r = await rows<{ proname: string }>(
      `select p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.prosecdef
        and not exists (select 1 from unnest(coalesce(p.proconfig,'{}')) c where c like 'search_path=%')`,
    );
    expect(r.map((x) => x.proname)).toEqual([]);
  });
  it("trigger and internal helper functions are not callable by signed-in users", async () => {
    const r = await rows<{ proname: string }>(
      `select p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public'
        and (p.prorettype = 'trigger'::regtype or p.proname in ('internal_notify','internal_event','apply_delivery'))
        and has_function_privilege('authenticated', p.oid, 'execute')`,
    );
    expect(r.map((x) => x.proname)).toEqual([]);
  });
  it("public views (if any) run with the caller's privileges (security_invoker)", async () => {
    const r = await rows<{ relname: string }>(
      `select c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='v'
        and not coalesce(c.reloptions::text[] @> array['security_invoker=true'], false)`,
    );
    expect(r.map((x) => x.relname)).toEqual([]);
  });
  it("only reference tables have an unconditional (true) policy, and only for SELECT", async () => {
    const r = await rows<{ tablename: string; cmd: string }>(
      `select tablename, cmd from pg_policies where schemaname='public' and (qual='true' or with_check='true')`,
    );
    const bad = r.filter((x) => !(["incidents", "affected_areas"].includes(x.tablename) && x.cmd === "SELECT"));
    expect(bad).toEqual([]);
  });
  it("no policy grants access to PUBLIC or anon", async () => {
    const r = await rows<{ tablename: string; policyname: string }>(
      `select tablename, policyname from pg_policies where schemaname='public' and (roles::text like '%anon%' or roles::text = '{public}')`,
    );
    expect(r).toEqual([]);
  });
});
