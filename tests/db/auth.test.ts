// Authentication/authorization database tests (Phase 6). Every check runs as a restricted `authenticated` identity
// (never the superuser) against ALL migrations on in-memory Postgres. Auth (GoTrue) itself is NOT exercised here; its
// signup is simulated by inserting into a stub auth.users table so the real signup trigger runs. Synthetic data only.
import { beforeAll, describe, expect, it } from "vitest";
import { INC, ORG_A, ORG_B, ORG_G, ORG_H, U, makeDb } from "./helpers";

let h: Awaited<ReturnType<typeof makeDb>>;
beforeAll(async () => {
  h = await makeDb();
});
const as = <T>(u: string, fn: () => Promise<T>) => h.as(u, fn);
const q = (sql: string) => h.db.query(sql);
const x = (sql: string) => h.db.exec(sql);
const n = (sql: string) => h.count(sql);
const row = async <T>(sql: string) => (await q(sql)).rows[0] as T;
const denied =
  /permission denied|row-level security|violates check constraint|not authorized|cannot|not available|not eligible|not allowed|invalid/i;

describe("signup creates a restricted citizen only (metadata is never trusted)", () => {
  it("a new auth user becomes an approved citizen", async () => {
    await h.signUp("66666666-6666-4666-8666-000000000001", "new1@demo.floodshield.test", { display_name: "New One" });
    const p = await row<{ role: string; account_status: string; display_name: string }>(
      `select role, account_status, display_name from public.profiles where id='66666666-6666-4666-8666-000000000001'`,
    );
    expect(p).toMatchObject({ role: "citizen", account_status: "approved", display_name: "New One" });
  });
  it("metadata asking for a privileged role or status is ignored", async () => {
    await h.signUp("66666666-6666-4666-8666-000000000002", "evil@demo.floodshield.test", {
      role: "government",
      account_status: "approved",
      display_name: "Evil",
      user_role: "government",
      app_role: "government",
    });
    const p = await row<{ role: string; role_granted_at: string | null }>(
      `select role, role_granted_at from public.profiles where id='66666666-6666-4666-8666-000000000002'`,
    );
    expect(p.role).toBe("citizen");
    expect(p.role_granted_at).toBeNull();
  });
  it("overlong or empty display names are bounded; the email local part is the fallback", async () => {
    await h.signUp("66666666-6666-4666-8666-000000000003", "fallback.name@demo.floodshield.test", { display_name: "   " });
    await h.signUp("66666666-6666-4666-8666-000000000004", "long@demo.floodshield.test", { display_name: "x".repeat(500) });
    expect(
      (await row<{ display_name: string }>(`select display_name from public.profiles where id='66666666-6666-4666-8666-000000000003'`))
        .display_name,
    ).toBe("fallback.name");
    expect(
      (await row<{ display_name: string }>(`select display_name from public.profiles where id='66666666-6666-4666-8666-000000000004'`))
        .display_name,
    ).toHaveLength(80);
  });
  it("the database refuses a privileged role without a recorded grant", async () => {
    await expect(x(`update public.profiles set role='government' where id='${U.applicant}'`)).rejects.toThrow(
      /profiles_privileged_role_granted/,
    );
  });
});

describe("users cannot change their own privileges", () => {
  it("cannot update role, status or grant columns; may update display_name", async () => {
    for (const col of [
      "role='government'",
      "account_status='approved'",
      "role_granted_at=now()",
      "status_reason='x'",
      "status_changed_by=id",
    ]) {
      await expect(
        as(U.applicant, () => q(`update public.profiles set ${col} where id='${U.applicant}'`)),
        col,
      ).rejects.toThrow(/permission denied/);
    }
    expect(
      (await as(U.applicant, () => q(`update public.profiles set display_name='Renamed (sim)' where id='${U.applicant}'`))).affectedRows,
    ).toBe(1);
  });
  it("cannot edit another user's profile or insert/delete profiles", async () => {
    expect((await as(U.applicant, () => q(`update public.profiles set display_name='Hijack' where id='${U.citizen}'`))).affectedRows).toBe(
      0,
    );
    await expect(
      as(U.applicant, () => x(`insert into public.profiles (id, role, display_name) values (gen_random_uuid(),'citizen','x')`)),
    ).rejects.toThrow(/permission denied/);
    await expect(as(U.applicant, () => x(`delete from public.profiles where id='${U.applicant}'`))).rejects.toThrow(/permission denied/);
  });
  it("cannot read other users' profiles", async () => {
    expect(await as(U.applicant, () => n("public.profiles"))).toBe("1");
  });
  it("cannot create or alter memberships or organizations", async () => {
    await expect(
      as(U.applicant, () => x(`insert into public.memberships (profile_id, organization_id) values ('${U.applicant}','${ORG_G}')`)),
    ).rejects.toThrow(/permission denied/);
    await expect(as(U.ngo, () => x(`update public.memberships set org_role='coordinator' where profile_id='${U.ngo}'`))).rejects.toThrow(
      /permission denied/,
    );
    await expect(as(U.gov, () => x(`update public.organizations set name='Renamed'`))).rejects.toThrow(/permission denied/);
    await expect(
      as(U.gov, () => x(`insert into public.memberships (profile_id, organization_id) values ('${U.applicant}','${ORG_G}')`)),
    ).rejects.toThrow(/permission denied/);
  });
  it("anon has no access to the new objects or functions", async () => {
    await expect(h.as("anon", () => q(`select * from public.access_requests`))).rejects.toThrow(/permission denied/);
    await expect(h.as("anon", () => q(`select public.approve_access_request(gen_random_uuid(), null)`))).rejects.toThrow(
      /permission denied/,
    );
    await expect(h.as("anon", () => q(`select public.choose_donor_role()`))).rejects.toThrow(/permission denied/);
  });
});

describe("access requests", () => {
  let reqGov = "",
    reqNgo = "";
  const ins = (user: string, role: string, org: string, extra = "") =>
    `insert into public.access_requests (user_id, requested_role, organization_id, justification ${extra ? "," + extra.split("=")[0] : ""}) values ('${user}','${role}','${org}','I work at this organization.' ${extra ? "," + extra.split("=")[1] : ""})`;

  it("a citizen can file a request for themselves; names are snapshotted by the database", async () => {
    await as(U.applicant, () => x(ins(U.applicant, "government", ORG_G)));
    await as(U.applicant2, () => x(ins(U.applicant2, "rescue_ngo", ORG_A)));
    const r = await row<{ id: string; applicant_name: string; organization_name: string; status: string }>(
      `select id, applicant_name, organization_name, status from public.access_requests where user_id='${U.applicant}'`,
    );
    expect(r).toMatchObject({ applicant_name: "Renamed (sim)", status: "pending" });
    expect(r.organization_name).toContain("Flood Authority");
    reqGov = r.id;
    reqNgo = (await row<{ id: string }>(`select id from public.access_requests where user_id='${U.applicant2}'`)).id;
  });
  it("cannot file for someone else, pre-set a decision, or mismatch role and organization type", async () => {
    await expect(as(U.applicant, () => x(ins(U.citizen, "government", ORG_G)))).rejects.toThrow(denied);
    await expect(as(U.citizen, () => x(ins(U.citizen, "government", ORG_G, "status='approved'")))).rejects.toThrow(denied);
    await expect(as(U.citizen, () => x(ins(U.citizen, "government", ORG_G, `decided_by='${U.gov}'`)))).rejects.toThrow(denied);
    await expect(as(U.citizen, () => x(ins(U.citizen, "government", ORG_A)))).rejects.toThrow(/organization type/);
    await expect(as(U.citizen, () => x(ins(U.citizen, "rescue_ngo", ORG_G)))).rejects.toThrow(/organization type/);
    await expect(as(U.citizen, () => x(ins(U.citizen, "citizen", ORG_G)))).rejects.toThrow(denied);
  });
  it("only one open request per user and organization", async () => {
    await expect(as(U.applicant, () => x(ins(U.applicant, "government", ORG_G)))).rejects.toThrow(/duplicate|unique/i);
  });
  it("staff users cannot file requests; users cannot read others' requests", async () => {
    await expect(as(U.ngo, () => x(ins(U.ngo, "government", ORG_G)))).rejects.toThrow(denied);
    expect(await as(U.citizen2, () => n("public.access_requests"))).toBe("0");
    expect(await as(U.applicant, () => n("public.access_requests"))).toBe("1");
  });
  it("users cannot update or delete requests directly (including to approve themselves)", async () => {
    await expect(as(U.applicant, () => q(`update public.access_requests set status='approved' where id='${reqGov}'`))).rejects.toThrow(
      /permission denied/,
    );
    await expect(as(U.applicant, () => q(`delete from public.access_requests where id='${reqGov}'`))).rejects.toThrow(/permission denied/);
  });
  it("the organization directory is limited to public users and exposes only id, name and kind", async () => {
    const r = await as(U.applicant, () => q(`select * from public.list_requestable_organizations()`));
    expect(r.rows.length).toBe(4);
    expect(Object.keys(r.rows[0] as object).sort()).toEqual(["id", "kind", "name"]);
    expect((await as(U.ngo, () => q(`select * from public.list_requestable_organizations()`))).rows).toHaveLength(0);
  });

  it("approval authority: not the applicant, not an ordinary member, not another agency's coordinator, not a responder", async () => {
    for (const who of [U.applicant, U.gov2, U.gov3, U.ngo, U.citizen2, U.donor]) {
      await expect(
        as(who, () => q(`select public.approve_access_request('${reqGov}', 'x')`)),
        who,
      ).rejects.toThrow(denied);
    }
    expect(await row<{ status: string }>(`select status from public.access_requests where id='${reqGov}'`)).toMatchObject({
      status: "pending",
    });
  });
  it("coordinators see requests they may decide; others do not", async () => {
    expect(await as(U.gov, () => n("public.access_requests"))).toBe("2"); // gov request for ORG_G + responder request (any government coordinator)
    expect(await as(U.gov3, () => n("public.access_requests"))).toBe("1"); // only the responder request, not ORG_G's government request
    expect(await as(U.gov2, () => n("public.access_requests"))).toBe("0");
  });
  it("the same-organization coordinator approves: role, grant and membership are set atomically and audited", async () => {
    await as(U.gov, () => q(`select public.approve_access_request('${reqGov}', 'verified by coordinator')`));
    const p = await row<{ role: string; role_granted_by: string; account_status: string }>(
      `select role, role_granted_by, account_status from public.profiles where id='${U.applicant}'`,
    );
    expect(p).toMatchObject({ role: "government", role_granted_by: U.gov, account_status: "approved" });
    expect(
      await row<{ status: string; org_role: string }>(
        `select status, org_role from public.memberships where profile_id='${U.applicant}' and organization_id='${ORG_G}'`,
      ),
    ).toEqual({ status: "active", org_role: "member" });
    const a = await row<{ c: number }>(
      `select count(*)::int c from public.audit_events where entity_type='access_requests' and entity_id='${reqGov}' and actor_id='${U.gov}'`,
    );
    expect(a.c).toBeGreaterThan(0);
    await expect(as(U.gov, () => q(`select public.approve_access_request('${reqGov}', null)`))).rejects.toThrow(denied); // already decided
  });
  it("any government coordinator approves a responder; the new responder is NOT a coordinator", async () => {
    await as(U.gov3, () => q(`select public.approve_access_request('${reqNgo}', null)`));
    expect(await row<{ role: string }>(`select role from public.profiles where id='${U.applicant2}'`)).toEqual({ role: "rescue_ngo" });
    expect((await row<{ org_role: string }>(`select org_role from public.memberships where profile_id='${U.applicant2}'`)).org_role).toBe(
      "member",
    );
    expect(await as(U.applicant2, () => n("public.organizations"))).toBe("1"); // sees only its own organization
  });
  it("a newly approved member cannot approve anyone (no coordinator, no privilege chain)", async () => {
    await as(U.citizen, () => x(ins(U.citizen, "government", ORG_G)));
    const id = (await row<{ id: string }>(`select id from public.access_requests where user_id='${U.citizen}' and status='pending'`)).id;
    await expect(as(U.applicant, () => q(`select public.approve_access_request('${id}', null)`))).rejects.toThrow(denied);
    await as(U.gov, () => q(`select public.reject_access_request('${id}', 'not a staff member')`));
    expect(await row<{ status: string }>(`select status from public.access_requests where id='${id}'`)).toEqual({ status: "rejected" });
    expect((await row<{ role: string }>(`select role from public.profiles where id='${U.citizen}'`)).role).toBe("citizen");
  });
  it("the applicant may withdraw their own pending request only", async () => {
    await as(U.citizen, () => x(ins(U.citizen, "rescue_ngo", ORG_B)));
    const id = (await row<{ id: string }>(`select id from public.access_requests where user_id='${U.citizen}' and status='pending'`)).id;
    await expect(as(U.citizen2, () => q(`select public.withdraw_access_request('${id}')`))).rejects.toThrow(denied);
    await as(U.citizen, () => q(`select public.withdraw_access_request('${id}')`));
    expect((await row<{ status: string }>(`select status from public.access_requests where id='${id}'`)).status).toBe("withdrawn");
  });
});

describe("account status and revocation", () => {
  it("a pending or suspended account loses access immediately (role resolves to null)", async () => {
    expect((await as(U.donor2, () => q(`select public.current_app_role() r`))).rows[0]).toEqual({ r: "donor" });
    await x(`update public.profiles set account_status='pending' where id='${U.donor2}'`);
    expect((await as(U.donor2, () => q(`select public.current_app_role() r`))).rows[0]).toEqual({ r: null });
    expect(await as(U.donor2, () => n("public.needs"))).toBe("0");
    await x(`update public.profiles set account_status='approved' where id='${U.donor2}'`);
    expect(await as(U.donor2, () => n("public.needs"))).toBe("1");
  });
  it("a suspended citizen cannot read operational data or write requests, but can still read their own profile", async () => {
    await x(`update public.profiles set account_status='suspended' where id='${U.citizen2}'`);
    expect(await as(U.citizen2, () => n("public.help_requests"))).toBe("0");
    expect(await as(U.citizen2, () => n("public.alerts"))).toBe("0");
    await expect(
      as(U.citizen2, () =>
        x(
          `insert into public.help_requests (incident_id,requester_id,idempotency_key,description) values ('${INC}','${U.citizen2}','s1','blocked')`,
        ),
      ),
    ).rejects.toThrow(denied);
    expect((await as(U.citizen2, () => q(`select account_status from public.profiles`))).rows).toEqual([{ account_status: "suspended" }]);
    await x(`update public.profiles set account_status='approved' where id='${U.citizen2}'`);
  });
  it("a staff user with no active membership has no role (membership is required for staff roles)", async () => {
    await x(`update public.memberships set status='suspended' where profile_id='${U.ngo2}'`);
    expect(await as(U.ngo2, () => n("public.shelters"))).toBe("1"); // only verified shelters (public view), no staff view
    expect((await as(U.ngo2, () => q(`select public.current_app_role() r`))).rows[0]).toEqual({ r: null });
    await x(`update public.memberships set status='active' where profile_id='${U.ngo2}'`);
    expect((await as(U.ngo2, () => q(`select public.current_app_role() r`))).rows[0]).toEqual({ r: "rescue_ngo" });
  });
  it("set_account_status: coordinators may suspend members; not themselves, peers outside their org, or via invalid statuses", async () => {
    await expect(as(U.gov, () => q(`select public.set_account_status('${U.gov}', 'suspended', 'x')`))).rejects.toThrow(/cannot change own/);
    await expect(as(U.gov, () => q(`select public.set_account_status('${U.gov3}', 'suspended', 'x')`))).rejects.toThrow(denied); // other agency
    await expect(as(U.gov2, () => q(`select public.set_account_status('${U.gov}', 'suspended', 'x')`))).rejects.toThrow(denied); // not a coordinator
    await expect(as(U.gov, () => q(`select public.set_account_status('${U.gov2}', 'pending', 'x')`))).rejects.toThrow(/invalid/);
    await expect(as(U.citizen, () => q(`select public.set_account_status('${U.citizen2}', 'suspended', 'x')`))).rejects.toThrow(denied);
    await as(U.gov, () => q(`select public.set_account_status('${U.gov2}', 'suspended', 'policy review')`));
    expect((await as(U.gov2, () => q(`select public.current_app_role() r`))).rows[0]).toEqual({ r: null });
    await as(U.gov, () => q(`select public.set_account_status('${U.gov2}', 'approved', null)`));
    expect((await as(U.gov2, () => q(`select public.current_app_role() r`))).rows[0]).toEqual({ r: "government" });
  });
  it("any government coordinator may suspend a responder; a revoked account loses its memberships", async () => {
    await as(U.gov3, () => q(`select public.set_account_status('${U.ngo}', 'revoked', 'left the organization')`));
    expect(await row<{ status: string }>(`select status from public.memberships where profile_id='${U.ngo}'`)).toEqual({
      status: "revoked",
    });
    expect((await as(U.ngo, () => q(`select public.current_app_role() r`))).rows[0]).toEqual({ r: null });
    await x(`update public.profiles set account_status='approved' where id='${U.ngo}'`);
    expect((await as(U.ngo, () => q(`select public.current_app_role() r`))).rows[0]).toEqual({ r: null }); // reinstated but membership still revoked
    await x(`update public.memberships set status='active' where profile_id='${U.ngo}'`);
  });
  it("revoke_membership demotes a user with no remaining membership to citizen, and is org-scoped", async () => {
    await expect(as(U.gov, () => q(`select public.revoke_membership('${U.gov3}', '${ORG_H}')`))).rejects.toThrow(denied); // another agency
    await expect(as(U.gov, () => q(`select public.revoke_membership('${U.gov}', '${ORG_G}')`))).rejects.toThrow(/own/);
    await as(U.gov3, () => q(`select public.revoke_membership('${U.ngo2}', '${ORG_B}')`));
    expect(
      await row<{ role: string; role_granted_at: string | null }>(`select role, role_granted_at from public.profiles where id='${U.ngo2}'`),
    ).toEqual({ role: "citizen", role_granted_at: null });
    expect((await as(U.ngo2, () => q(`select public.current_app_role() r`))).rows[0]).toEqual({ r: "citizen" });
    expect(await as(U.ngo2, () => n("public.memberships"))).toBe("1"); // sees its own (revoked) membership row only
  });
});

describe("cross-organization isolation", () => {
  it("a government user sees membership rows only for their own organization, never another agency's", async () => {
    const mine = await as(U.gov3, () => q(`select distinct organization_id o from public.memberships`));
    for (const r of mine.rows as { o: string }[]) expect(r.o).toBe(ORG_H);
    const g = await as(U.gov, () => q(`select profile_id p, organization_id o from public.memberships`));
    expect((g.rows as { p: string; o: string }[]).some((r) => r.o === ORG_H)).toBe(false);
    expect((g.rows as { p: string; o: string }[]).some((r) => r.p === U.gov3)).toBe(false);
  });
  it("a responder cannot see another organization's memberships or access requests", async () => {
    expect(await as(U.ngo, () => n("public.memberships"))).toBe("1");
    expect(await as(U.ngo, () => n("public.access_requests"))).toBe("0");
  });
});

describe("donor role choice is restricted and one-way", () => {
  it("a citizen without records may become a donor; staff and users with citizen records may not", async () => {
    await as(U.applicant2 === U.applicant ? U.citizen : "66666666-6666-4666-8666-000000000001", () =>
      q(`select public.choose_donor_role()`),
    );
    expect((await row<{ role: string }>(`select role from public.profiles where id='66666666-6666-4666-8666-000000000001'`)).role).toBe(
      "donor",
    );
    await expect(as(U.citizen, () => q(`select public.choose_donor_role()`))).rejects.toThrow(denied); // has requests
    await expect(as(U.gov, () => q(`select public.choose_donor_role()`))).rejects.toThrow(denied);
  });
});

describe("audit log integrity and scope", () => {
  it("security events were recorded without secrets or free text", async () => {
    const r = await q(
      `select action, before::text b, after::text a from public.audit_events where entity_type in ('profiles','memberships','access_requests')`,
    );
    expect(r.rows.length).toBeGreaterThan(5);
    const blob = JSON.stringify(r.rows);
    expect(blob).not.toMatch(/I work at this organization|justification|password|token|raw_user_meta_data/i);
  });
  it("organization-scoped reads: a government coordinator sees own-organization and unscoped events, not another agency's", async () => {
    const gOrg = await as(U.gov, () => q(`select distinct organization_id o from public.audit_events where organization_id is not null`));
    for (const r of gOrg.rows as { o: string }[]) expect([ORG_G]).toContain(r.o);
    const hOrg = await as(U.gov3, () => q(`select distinct organization_id o from public.audit_events where organization_id is not null`));
    for (const r of hOrg.rows as { o: string }[]) expect([ORG_H]).toContain(r.o);
  });
  it("ordinary users and staff outside government cannot read, modify or delete audit history", async () => {
    for (const who of [U.citizen, U.donor, U.ngo]) expect(await as(who, () => n("public.audit_events"))).toBe("0");
    await expect(as(U.applicant2, () => x(`update public.audit_events set action='x'`))).rejects.toThrow(/permission denied/);
    await expect(as(U.gov, () => x(`delete from public.audit_events`))).rejects.toThrow(/permission denied/);
    await expect(as(U.gov, () => x(`insert into public.audit_events (action, entity_type) values ('forged','x')`))).rejects.toThrow(
      /permission denied/,
    );
  });
});

describe("cross-user isolation still holds for citizens and donors", () => {
  it("a citizen reads only their own requests and no other user's contact details", async () => {
    expect(await as(U.citizen, () => n("public.help_requests"))).toBe("1");
    expect(await as(U.donor, () => n("public.help_requests"))).toBe("0");
    expect(await as(U.donor, () => n("public.damage_reports"))).toBe("0");
  });
});
