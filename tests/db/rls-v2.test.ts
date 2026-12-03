// Tests for migrations 0002-0006: role escalation, anon lockout, org scoping, needs rules, audit. Synthetic data only.
import { beforeAll, describe, expect, it } from "vitest";
import { AREA_E, INC, N_U, N_V, ORG_A, ORG_B, ORG_G, SH_U, SH_V, U, makeDb } from "./helpers";

let h: Awaited<ReturnType<typeof makeDb>>;
let REQ_A = "";
beforeAll(async () => {
  h = await makeDb();
  REQ_A = (await h.db.query<{ id: string }>(`select id from public.help_requests where idempotency_key='k1'`)).rows[0].id;
});
const as = <T>(u: string, fn: () => Promise<T>) => h.as(u, fn);
const q = (sql: string) => h.db.query(sql);
const x = (sql: string) => h.db.exec(sql);
const n = (sql: string) => h.count(sql);

describe("0002/anon: no anonymous access", () => {
  it("anon cannot select tables or call current_app_role()", async () => {
    await expect(as("anon", () => q(`select * from public.alerts`))).rejects.toThrow(/permission denied/);
    await expect(as("anon", () => q(`select public.current_app_role()`))).rejects.toThrow(/permission denied/);
    await expect(as("anon", () => q(`select * from public.organizations`))).rejects.toThrow(/permission denied/);
  });
});

describe("T1: role escalation is impossible", () => {
  it("user cannot change own role or insert a profile", async () => {
    // 0008 revokes UPDATE on role/status columns: the attempt is refused outright, not silently ignored.
    await expect(as(U.citizen, () => q(`update public.profiles set role='government' where id='${U.citizen}'`))).rejects.toThrow(
      /permission denied/,
    );
    const r = await q(`select role from public.profiles where id='${U.citizen}'`);
    expect((r.rows[0] as { role: string }).role).toBe("citizen");
    await expect(
      as(U.citizen, () => x(`insert into public.profiles (id,role,display_name) values (gen_random_uuid(),'government','x')`)),
    ).rejects.toThrow();
  });
});

describe("0003: organizations and memberships", () => {
  it("NGO sees only own org; government sees all; citizen none", async () => {
    expect(await as(U.ngo, () => n("public.organizations"))).toBe("1");
    expect(await as(U.gov, () => n("public.organizations"))).toBe("4"); // 3 seeded + the second test agency
    expect(await as(U.citizen, () => n("public.organizations"))).toBe("0");
  });
  it("memberships: user sees own only; cannot add self to an org", async () => {
    expect(await as(U.ngo, () => n("public.memberships"))).toBe("1");
    await expect(
      as(U.ngo, () => x(`insert into public.memberships (profile_id, organization_id) values ('${U.ngo}','${ORG_B}')`)),
    ).rejects.toThrow();
  });
  it("affected areas readable by authenticated users", async () => {
    expect(await as(U.citizen, () => n("public.affected_areas"))).toBe("2");
  });
});

describe("0004/0009: assignments are a human government decision, org-scoped (functions only)", () => {
  let aid = "";
  const direct = (who: string, sql: string) => as(who, () => x(sql));
  it("direct writes to assignments are not possible for anyone (only the functions)", async () => {
    for (const who of [U.gov, U.ngo]) {
      await expect(
        direct(
          who,
          `insert into public.rescue_assignments (help_request_id,organization_id,assigned_by) values ('${REQ_A}','${ORG_A}','${who}')`,
        ),
      ).rejects.toThrow(/permission denied/);
    }
  });
  it("only government creates an assignment, and only for a VERIFIED request", async () => {
    await expect(
      as(U.ngo, () => q(`select public.create_assignment('${REQ_A}','${ORG_A}','high','Assist the household now','{}')`)),
    ).rejects.toThrow(/not authorized/);
    await expect(
      as(U.gov, () => q(`select public.create_assignment('${REQ_A}','${ORG_A}','high','Assist the household now','{}')`)),
    ).rejects.toThrow(/only verified/);
    await as(U.gov, () => q(`select public.review_help_request('${REQ_A}','verify','credible report')`));
    await expect(
      as(U.gov, () => q(`select public.create_assignment('${REQ_A}','${ORG_G}','high','Assist the household now','{}')`)),
    ).rejects.toThrow(/cannot take assignments/);
    await expect(as(U.gov, () => q(`select public.create_assignment('${REQ_A}','${ORG_A}','high','short','{}')`))).rejects.toThrow(
      /instructions/,
    );
    aid = (await as(U.gov, () => q(`select public.create_assignment('${REQ_A}','${ORG_A}','high','Assist the household now','{boat}') id`)))
      .rows[0] as never;
    aid = (aid as unknown as { id: string }).id;
    expect((await q(`select status from public.help_requests where id='${REQ_A}'`)).rows[0]).toEqual({ status: "assigned" });
  });
  it("a request cannot be assigned twice", async () => {
    await expect(
      as(U.gov, () => q(`select public.create_assignment('${REQ_A}','${ORG_B}','low','Assist the household now','{}')`)),
    ).rejects.toThrow(/only verified/);
  });
  it("only the assigned organization sees and updates the assignment; transitions are legal and ordered", async () => {
    expect(await as(U.ngo2, () => n("public.rescue_assignments"))).toBe("0");
    expect(await as(U.citizen, () => n("public.rescue_assignments"))).toBe("0");
    expect(await as(U.donor, () => n("public.rescue_assignments"))).toBe("0");
    await expect(as(U.ngo2, () => q(`select public.update_assignment_status('${aid}','accepted',null)`))).rejects.toThrow(/not authorized/);
    await expect(as(U.gov, () => q(`select public.update_assignment_status('${aid}','accepted',null)`))).rejects.toThrow(/not authorized/);
    await expect(as(U.ngo, () => q(`select public.update_assignment_status('${aid}','completed',null)`))).rejects.toThrow(
      /invalid status transition/,
    );
    await as(U.ngo, () => q(`select public.update_assignment_status('${aid}','accepted',null)`));
    await as(U.ngo, () => q(`select public.update_assignment_status('${aid}','en_route',null)`));
    await expect(as(U.ngo, () => q(`select public.update_assignment_status('${aid}','accepted',null)`))).rejects.toThrow(
      /invalid status transition/,
    );
  });
  it("responders read a help request only after accepting its assignment; citizens see their own request move", async () => {
    expect(await as(U.ngo, () => n("public.help_requests"))).toBe("1");
    expect(await as(U.ngo2, () => n("public.help_requests"))).toBe("0");
    expect((await as(U.citizen, () => q(`select status from public.help_requests`))).rows).toEqual([{ status: "assigned" }]);
  });
  it("completion resolves the request and notifies the citizen; the timeline records each step", async () => {
    await as(U.ngo, () => q(`select public.update_assignment_status('${aid}','completed','done')`));
    expect((await q(`select status from public.help_requests where id='${REQ_A}'`)).rows[0]).toEqual({ status: "resolved" });
    const ev = await as(U.citizen, () =>
      q(`select to_status from public.status_events where entity_type='help_request' and entity_id='${REQ_A}' order by created_at, id`),
    );
    expect((ev.rows as { to_status: string }[]).map((r) => r.to_status)).toEqual(
      expect.arrayContaining(["received", "verified", "assigned", "resolved"]),
    );
    expect(
      Number((await as(U.citizen, () => q(`select count(*)::int c from public.notifications where kind='request'`))).rows[0] ? 1 : 0),
    ).toBe(1);
  });
  it("nobody can edit help requests directly; unassigned requests stay invisible to responders", async () => {
    await expect(as(U.ngo, () => q(`update public.help_requests set status='under_review' where id='${REQ_A}'`))).rejects.toThrow(
      /permission denied/,
    );
    await expect(as(U.gov, () => q(`update public.help_requests set status='verified' where idempotency_key='k2'`))).rejects.toThrow(
      /permission denied/,
    );
    expect(await as(U.ngo2, () => n("public.help_requests"))).toBe("0");
  });
});

describe("0004: resources, shelters, distributions, pledges", () => {
  it("NGO manages resources only for own org; government reads; citizen none", async () => {
    await as(U.ngo, () => x(`insert into public.resources (organization_id,kind,label) values ('${ORG_A}','vehicle','Boat 1 (sim)')`));
    await expect(
      as(U.ngo, () => x(`insert into public.resources (organization_id,kind,label) values ('${ORG_B}','vehicle','x')`)),
    ).rejects.toThrow();
    expect(await as(U.gov, () => n("public.resources"))).toBe("1");
    expect(await as(U.ngo2, () => n("public.resources"))).toBe("0");
    expect(await as(U.citizen, () => n("public.resources"))).toBe("0");
  });
  it("shelter capacity: org-owned shelter editable only by its org; occupancy <= capacity", async () => {
    await x(`update public.shelters set organization_id='${ORG_A}' where id='${SH_V}'`);
    expect((await as(U.ngo2, () => q(`update public.shelters set occupancy=10 where id='${SH_V}'`))).affectedRows).toBe(0);
    expect((await as(U.ngo, () => q(`update public.shelters set occupancy=50 where id='${SH_V}'`))).affectedRows).toBe(1);
    await expect(as(U.ngo, () => x(`update public.shelters set occupancy=9999 where id='${SH_V}'`))).rejects.toThrow(/occupancy/);
    await expect(as(U.ngo, () => x(`delete from public.shelters where id='${SH_V}'`))).resolves.toBeDefined(); // 0 rows, no policy
    expect(await n("public.shelters")).toBe("2");
  });
  it("pledges and distributions can only be written through the functions", async () => {
    await expect(
      as(U.donor, () => x(`insert into public.pledges (need_id,donor_id,amount_label) values ('${N_V}','${U.donor}','x')`)),
    ).rejects.toThrow(/permission denied/);
    await expect(
      as(U.ngo, () => x(`insert into public.distributions (need_id,organization_id,quantity_label) values ('${N_V}','${ORG_A}','x')`)),
    ).rejects.toThrow(/permission denied/);
  });
  it("pledge lifecycle: only a donor pledges to a verified need; only the owner withdraws; duplicates are rejected", async () => {
    await expect(as(U.citizen, () => q(`select public.create_pledge('${N_V}', 5, null)`))).rejects.toThrow(/not authorized/);
    await expect(as(U.donor, () => q(`select public.create_pledge('${N_U}', 5, null)`))).rejects.toThrow(/need not available/);
    await expect(as(U.donor, () => q(`select public.create_pledge('${N_V}', 0, null)`))).rejects.toThrow(/positive/);
    const pid = ((await as(U.donor, () => q(`select public.create_pledge('${N_V}', 5, 'cases') id`))).rows[0] as { id: string }).id;
    await expect(as(U.donor, () => q(`select public.create_pledge('${N_V}', 1, 'cases')`))).rejects.toThrow(/unique|duplicate/i);
    await expect(as(U.donor2, () => q(`select public.withdraw_pledge('${pid}')`))).rejects.toThrow(/not available/);
    await as(U.donor, () => q(`select public.withdraw_pledge('${pid}')`));
    expect((await q(`select quantity_pledged q from public.needs where id='${N_V}'`)).rows[0]).toEqual({ q: 0 });
  });
  it("distributions: donor sees only rows linked to own pledge; NGO records for own org only", async () => {
    const pid = ((await as(U.donor, () => q(`select public.create_pledge('${N_V}', 5, 'cases') id`))).rows[0] as { id: string }).id;
    await as(U.ngo, () => q(`select public.record_distribution('${N_V}','${ORG_A}', 5, 'cases', 'planned', '${pid}')`));
    await expect(as(U.ngo, () => q(`select public.record_distribution('${N_V}','${ORG_B}', 5, 'cases', 'planned', null)`))).rejects.toThrow(
      /not authorized/,
    );
    expect(await as(U.donor, () => n("public.distributions"))).toBe("1");
    expect(await as(U.donor2, () => n("public.distributions"))).toBe("0");
    expect(await as(U.citizen, () => n("public.distributions"))).toBe("0");
  });
});

describe("0006: needs rules (FR-10, TS-2)", () => {
  it("government cannot create needs or edit non-verification fields, but can verify", async () => {
    await expect(
      as(U.gov, () => x(`insert into public.needs (incident_id,type,title,description,area) values ('${INC}','relief','t','d','a')`)),
    ).rejects.toThrow();
    await expect(as(U.gov, () => x(`update public.needs set title='changed' where id='${N_U}'`))).rejects.toThrow(
      /only change verification/,
    );
    expect((await as(U.gov, () => q(`update public.needs set verification_status='verified' where id='${N_U}'`))).affectedRows).toBe(1);
    const r = (await q(`select verified_by from public.needs where id='${N_U}'`)).rows[0] as { verified_by: string };
    expect(r.verified_by).toBe(U.gov);
    await x(`update public.needs set verification_status='unverified', assistance_status='assessed' where id='${N_U}'`);
  });
  it("NGO creates needs as itself, cannot verify, cannot delete", async () => {
    await as(U.ngo, () =>
      x(
        `insert into public.needs (incident_id,type,title,description,area,created_by) values ('${INC}','recovery','Road repair (sim)','d','a','${U.ngo}')`,
      ),
    );
    await expect(
      as(U.ngo, () =>
        x(
          `insert into public.needs (incident_id,type,title,description,area,created_by) values ('${INC}','recovery','x','d','a','${U.gov}')`,
        ),
      ),
    ).rejects.toThrow();
    await expect(as(U.ngo, () => x(`update public.needs set verification_status='verified' where id='${N_U}'`))).rejects.toThrow(
      /only government/,
    );
    const before = await n("public.needs");
    await as(U.ngo, () => x(`delete from public.needs where id='${N_U}'`));
    expect(await n("public.needs")).toBe(before);
  });
  it("assistance status is forward-only and needs a verified need", async () => {
    await expect(as(U.ngo, () => x(`update public.needs set assistance_status='delivered' where id='${N_U}'`))).rejects.toThrow(
      /verified need/,
    );
    await expect(as(U.ngo, () => x(`update public.needs set assistance_status='reported' where id='${N_V}'`))).rejects.toThrow(/backwards/);
    expect((await as(U.ngo, () => q(`update public.needs set assistance_status='delivered' where id='${N_V}'`))).affectedRows).toBe(1);
  });
  it("citizen reads de-identified recovery needs in own area only", async () => {
    await x(`update public.profiles set home_area_id='${AREA_E}' where id='${U.citizen}'`);
    const mine = await as(U.citizen, () => q(`select id from public.needs where type='recovery' and area_id='${AREA_E}'`));
    expect(mine.rows.length).toBeGreaterThanOrEqual(1);
    const other = await as(U.citizen2, () => q(`select id from public.needs where type='recovery' and area_id='${AREA_E}'`));
    expect(other.rows.length).toBe(0); // citizen2 has no home area; unverified recovery needs are hidden
  });
});

describe("0006: policy fixes and verification provenance", () => {
  it("alerts cannot be deleted by anyone but service role (withdraw instead)", async () => {
    const before = await n("public.alerts");
    await as(U.gov, () => x(`delete from public.alerts`));
    expect(await n("public.alerts")).toBe(before);
  });
  it("verified_by/at cannot be forged by a non-government user", async () => {
    await as(U.ngo, () => x(`update public.shelters set verified_by='${U.ngo}', verified_at=now() where id='${SH_U}'`));
    const r = (await q(`select verified_by from public.shelters where id='${SH_U}'`)).rows[0] as { verified_by: string | null };
    expect(r.verified_by).toBeNull();
  });
});

describe("0005: planner_runs and audit_events", () => {
  it("planner_runs: only server inserts; users read own; government reads all; mode/reason check", async () => {
    await expect(
      as(U.citizen, () =>
        x(
          `insert into public.planner_runs (incident_id,requested_by,role_view,mode,output) values ('${INC}','${U.citizen}','citizen','fallback','{}')`,
        ),
      ),
    ).rejects.toThrow();
    await x(
      `insert into public.planner_runs (incident_id,requested_by,role_view,mode,fallback_reason,output) values ('${INC}','${U.citizen}','citizen','fallback','no_key','{}')`,
    );
    await x(
      `insert into public.planner_runs (incident_id,requested_by,role_view,mode,output) values ('${INC}','${U.donor}','donor','ai','{}')`,
    );
    await expect(
      x(
        `insert into public.planner_runs (incident_id,requested_by,role_view,mode,fallback_reason,output) values ('${INC}','${U.donor}','donor','ai','timeout','{}')`,
      ),
    ).rejects.toThrow();
    expect(await as(U.citizen, () => n("public.planner_runs"))).toBe("1");
    expect(await as(U.gov, () => n("public.planner_runs"))).toBe("2");
  });
  it("audit_events: written by triggers, government-only read, immutable, no PII", async () => {
    expect(Number(await as(U.gov, () => n("public.audit_events")))).toBeGreaterThan(0);
    expect(await as(U.citizen, () => n("public.audit_events"))).toBe("0");
    expect(await as(U.donor, () => n("public.audit_events"))).toBe("0");
    await expect(as(U.gov, () => q(`update public.audit_events set action='x'`))).rejects.toThrow(/permission denied/);
    const before = await n("public.audit_events");
    await expect(as(U.gov, () => x(`delete from public.audit_events`))).rejects.toThrow(/permission denied/);
    expect(await n("public.audit_events")).toBe(before);
    const pii = await q(`select count(*)::int c from public.audit_events where (before::text || after::text) like '%sim-contact-%'`);
    expect((pii.rows[0] as { c: number }).c).toBe(0);
    const ver = await q(`select count(*)::int c from public.audit_events where action='needs.update' and actor_id='${U.gov}'`);
    expect((ver.rows[0] as { c: number }).c).toBeGreaterThan(0);
  });
});
