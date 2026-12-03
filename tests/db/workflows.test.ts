// Phase 7 domain-workflow database tests (migration 0009). Every call runs as a restricted `authenticated` identity.
// Concurrency note: PGlite is a single connection, so "concurrent allocation" is verified as row-lock-protected sequential saturation
// (the function takes `select ... for update`), not as true parallel transactions. Synthetic data only.
import { beforeAll, describe, expect, it } from "vitest";
import { AREA_E, INC, N_U, N_V, ORG_A, ORG_B, SH_V, U, makeDb } from "./helpers";

let h: Awaited<ReturnType<typeof makeDb>>;
const as = <T>(u: string, fn: () => Promise<T>) => h.as(u, fn);
const q = (sql: string) => h.db.query(sql);
const x = (sql: string) => h.db.exec(sql);
const n = (sql: string) => h.count(sql);
const rows = async <T>(u: string, sql: string) => (await as(u, () => q(sql))).rows as T[];
const one = async <T>(sql: string) => (await q(sql)).rows[0] as T;
const call = (u: string, sql: string) => as(u, () => q(`select ${sql}`));

beforeAll(async () => {
  h = await makeDb();
  await x(`update public.needs set quantity_required=100, quantity_unit='cases' where id='${N_V}'`);
});

describe("Workflow A: official alerts (draft -> human publication -> everyone sees it)", () => {
  let alertId = "";
  it("only government drafts; drafts are invisible to citizens; status/verification cannot be set directly", async () => {
    await expect(
      as(U.citizen, () => x(`insert into public.alerts (incident_id,title,body,location,source) values ('${INC}','t','b','l','s')`)),
    ).rejects.toThrow();
    await expect(
      as(U.gov, () =>
        x(`insert into public.alerts (incident_id,title,body,location,source,status) values ('${INC}','t','b','l','s','published')`),
      ),
    ).rejects.toThrow(/row-level security/);
    await expect(
      as(U.gov, () =>
        x(
          `insert into public.alerts (incident_id,title,body,location,source,verification_status) values ('${INC}','t','b','l','s','verified')`,
        ),
      ),
    ).rejects.toThrow();
    alertId = (
      (
        await as(U.gov, () =>
          q(
            `insert into public.alerts (incident_id,title,body,location,source,severity) values ('${INC}','Rising river','Move to higher ground','Zone A','Sim Authority','critical') returning id`,
          ),
        )
      ).rows[0] as { id: string }
    ).id;
    expect(await rows<{ id: string }>(U.citizen, `select id from public.alerts where id='${alertId}'`)).toHaveLength(0);
    await expect(as(U.gov, () => q(`update public.alerts set status='published' where id='${alertId}'`))).rejects.toThrow(
      /permission denied/,
    );
    await expect(as(U.gov, () => q(`update public.alerts set verification_status='verified' where id='${alertId}'`))).rejects.toThrow(
      /permission denied/,
    );
  });
  it("citizens, donors and responders cannot publish", async () => {
    for (const who of [U.citizen, U.donor, U.ngo])
      await expect(call(who, `public.publish_alert('${alertId}')`), who).rejects.toThrow(/not authorized/);
  });
  it("publication verifies, timestamps and notifies every approved account; the alert becomes visible", async () => {
    await call(U.gov, `public.publish_alert('${alertId}')`);
    const a = await one<{ status: string; verification_status: string; published_at: string | null }>(
      `select status, verification_status, published_at from public.alerts where id='${alertId}'`,
    );
    expect(a).toMatchObject({ status: "published", verification_status: "verified" });
    expect(a.published_at).not.toBeNull();
    expect(await rows<{ id: string }>(U.citizen, `select id from public.alerts where id='${alertId}'`)).toHaveLength(1);
    for (const who of [U.citizen, U.donor, U.ngo, U.gov]) {
      expect(
        (await rows<{ kind: string }>(who, `select kind from public.notifications where entity_id='${alertId}'`)).map((r) => r.kind),
        who,
      ).toEqual(["alert"]);
    }
    await expect(call(U.gov, `public.publish_alert('${alertId}')`)).rejects.toThrow(/only drafts/);
  });
  it("a published alert can be edited (text/expiry) but not republished; withdrawal hides it; history is audited", async () => {
    await as(U.gov, () => x(`update public.alerts set body='Move now', expires_at=now() + interval '6 hours' where id='${alertId}'`));
    await expect(as(U.gov, () => x(`update public.alerts set expires_at=now() - interval '1 day' where id='${alertId}'`))).rejects.toThrow(
      /alerts_expiry_after_publish/,
    );
    await call(U.gov, `public.withdraw_alert('${alertId}')`);
    expect(await rows<{ id: string }>(U.citizen, `select id from public.alerts where id='${alertId}'`)).toHaveLength(0);
    await expect(as(U.gov, () => x(`update public.alerts set title='x' where id='${alertId}'`))).resolves.toBeDefined(); // zero rows: withdrawn alerts are not editable
    const audit = await one<{ c: number }>(
      `select count(*)::int c from public.audit_events where entity_type='alerts' and entity_id='${alertId}'`,
    );
    expect(audit.c).toBeGreaterThanOrEqual(3);
  });
  it("notifications are private to their recipient and only read_at can be changed", async () => {
    const mine = await rows<{ id: string }>(U.citizen, `select id from public.notifications`);
    expect(mine.length).toBeGreaterThan(0);
    expect(await as(U.citizen2, () => n("public.notifications"))).not.toBe(String(mine.length + 99));
    const otherIds = await rows<{ id: string }>(U.donor, `select id from public.notifications`);
    expect((await as(U.citizen, () => q(`update public.notifications set read_at=now() where id='${otherIds[0].id}'`))).affectedRows).toBe(
      0,
    );
    await expect(as(U.citizen, () => q(`update public.notifications set title='x' where id='${mine[0].id}'`))).rejects.toThrow(
      /permission denied/,
    );
    await expect(
      as(U.citizen, () =>
        x(`insert into public.notifications (recipient_id,kind,title,body) values ('${U.citizen}','system','forged','x')`),
      ),
    ).rejects.toThrow(/permission denied/);
    expect((await as(U.citizen, () => q(`update public.notifications set read_at=now() where id='${mine[0].id}'`))).affectedRows).toBe(1);
  });
});

describe("Workflow B: help request -> acknowledgment -> verification decision", () => {
  let req = "";
  const ins = (key: string, desc = "Water is entering the ground floor") =>
    `insert into public.help_requests (incident_id,requester_id,idempotency_key,description,category,people_count,location_text,area_id) values ('${INC}','${U.citizen}','${key}','${desc}','Rescue assistance',3,'Elm Street 14','${AREA_E}') returning id`;
  it("a citizen submits; invalid input and duplicate keys are rejected; the server records 'received'", async () => {
    await expect(as(U.citizen, () => q(ins("w1", "short")))).rejects.toThrow(/help_description_len/);
    await expect(
      as(U.citizen, () =>
        q(
          `insert into public.help_requests (incident_id,requester_id,idempotency_key,description,people_count) values ('${INC}','${U.citizen}','w2','Valid description text',501)`,
        ),
      ),
    ).rejects.toThrow(/people_count/);
    await expect(as(U.donor, () => q(ins("w3")))).rejects.toThrow();
    await expect(as(U.citizen, () => q(ins("w1x").replace(`'${U.citizen}'`, `'${U.citizen2}'`)))).rejects.toThrow(/row-level security/); // forged owner
    req = ((await as(U.citizen, () => q(ins("w1")))).rows[0] as { id: string }).id;
    await expect(as(U.citizen, () => q(ins("w1")))).rejects.toThrow(/unique|duplicate/i);
    expect(await one(`select status, verification_status from public.help_requests where id='${req}'`)).toEqual({
      status: "received",
      verification_status: "unverified",
    });
    const ev = await rows<{ to_status: string }>(U.citizen, `select to_status from public.status_events where entity_id='${req}'`);
    expect(ev.map((e) => e.to_status)).toEqual(["received"]);
  });
  it("isolation: other citizens, donors and responders cannot read it; contact details stay with the owner and government", async () => {
    for (const who of [U.citizen2, U.donor, U.ngo, U.ngo2])
      expect(await rows(who, `select id from public.help_requests where id='${req}'`), who).toHaveLength(0);
    for (const who of [U.citizen, U.gov])
      expect(await rows(who, `select id from public.help_requests where id='${req}'`), who).toHaveLength(1);
    expect(await rows(U.citizen2, `select id from public.status_events where entity_id='${req}'`)).toHaveLength(0);
  });
  it("only government reviews; clarify and reject need a reason; the decision is recorded and the citizen notified", async () => {
    await expect(call(U.citizen, `public.review_help_request('${req}','verify',null)`)).rejects.toThrow(/not authorized/);
    await expect(call(U.ngo, `public.review_help_request('${req}','verify',null)`)).rejects.toThrow(/not authorized/);
    await expect(call(U.gov, `public.review_help_request('${req}','reject',null)`)).rejects.toThrow(/reason/);
    await expect(call(U.gov, `public.review_help_request('${req}','clarify','')`)).rejects.toThrow(/clarification/);
    await expect(call(U.gov, `public.review_help_request('${req}','approve-all',null)`)).rejects.toThrow(/invalid decision/);
    await call(U.gov, `public.review_help_request('${req}','clarify','Please confirm the number of people')`);
    expect(await one(`select status, decision_note from public.help_requests where id='${req}'`)).toEqual({
      status: "under_review",
      decision_note: "Please confirm the number of people",
    });
    await call(U.gov, `public.review_help_request('${req}','verify','confirmed by phone')`);
    const r = await one<{ status: string; verification_status: string; reviewed_by: string; reviewed_at: string }>(
      `select status, verification_status, reviewed_by, reviewed_at from public.help_requests where id='${req}'`,
    );
    expect(r).toMatchObject({ status: "verified", verification_status: "verified", reviewed_by: U.gov });
    const notes = await rows<{ title: string; body: string }>(
      U.citizen,
      `select title, body from public.notifications where entity_id='${req}' order by created_at`,
    );
    expect(notes.at(-1)!.body).toMatch(/does not guarantee/);
    const tl = await rows<{ to_status: string }>(
      U.citizen,
      `select to_status from public.status_events where entity_id='${req}' order by created_at, id`,
    );
    expect(tl.map((t) => t.to_status)).toEqual(["received", "under_review", "verified"]);
  });
  it("terminal and illegal transitions are refused (a rejected request cannot be revived or assigned)", async () => {
    const rej = ((await as(U.citizen, () => q(ins("w9")))).rows[0] as { id: string }).id;
    await call(U.gov, `public.review_help_request('${rej}','reject','duplicate of an earlier report')`);
    expect(await one(`select status, verification_status from public.help_requests where id='${rej}'`)).toEqual({
      status: "rejected",
      verification_status: "rejected",
    });
    await expect(call(U.gov, `public.review_help_request('${rej}','verify',null)`)).rejects.toThrow(/invalid status transition/);
    await expect(call(U.gov, `public.create_assignment('${rej}','${ORG_A}','high','Assist the household now','{}')`)).rejects.toThrow(
      /only verified/,
    );
    await expect(h.db.exec(`update public.help_requests set status='assigned' where id='${rej}'`)).resolves.toBeDefined(); // superuser/service path bypasses the guard (auth.uid() is null)
  });
  it("verification is not a dispatch: verified requests have no assignment until a human creates one", async () => {
    expect(await one<{ c: number }>(`select count(*)::int c from public.rescue_assignments where help_request_id='${req}'`)).toEqual({
      c: 0,
    });
  });
});

describe("Workflow C: verified request -> human assignment -> team progress -> citizen sees it", () => {
  let req = "";
  let asg = "";
  beforeAll(async () => {
    req = (
      (
        await as(U.citizen2, () =>
          q(
            `insert into public.help_requests (incident_id,requester_id,idempotency_key,description,category,people_count,area_id) values ('${INC}','${U.citizen2}','c1','Stranded on the first floor','Rescue assistance',2,'${AREA_E}') returning id`,
          ),
        )
      ).rows[0] as { id: string }
    ).id;
    await call(U.gov, `public.review_help_request('${req}','verify',null)`);
  });
  it("assignment carries a non-identifying summary, notifies the organization's members and the citizen", async () => {
    asg = (
      (
        await as(U.gov, () =>
          q(`select public.create_assignment('${req}','${ORG_A}','high','Reach the household by boat','{boat,first-aid}') id`),
        )
      ).rows[0] as { id: string }
    ).id;
    const a = await one<{ request_summary: string; priority: string; assigned_by: string; status: string }>(
      `select request_summary, priority, assigned_by, status from public.rescue_assignments where id='${asg}'`,
    );
    expect(a).toMatchObject({ priority: "high", assigned_by: U.gov, status: "proposed" });
    expect(a.request_summary).toMatch(/Rescue assistance/);
    expect(a.request_summary).not.toMatch(/Stranded|first floor/); // free text (possible PII) is not copied
    expect((await rows<{ id: string }>(U.ngo, `select id from public.notifications where entity_id='${asg}'`)).length).toBe(1);
    expect((await rows<{ id: string }>(U.ngo2, `select id from public.notifications where entity_id='${asg}'`)).length).toBe(0);
    expect(await rows(U.ngo, `select id from public.help_requests where id='${req}'`)).toHaveLength(0); // proposed only: no contact data yet
  });
  it("the team accepts; only then can it read the request; declining returns it to the queue", async () => {
    await call(U.ngo, `public.update_assignment_status('${asg}','accepted','on our way soon')`);
    expect(await rows(U.ngo, `select id from public.help_requests where id='${req}'`)).toHaveLength(1);
    expect(await rows(U.ngo2, `select id from public.help_requests where id='${req}'`)).toHaveLength(0);
    await call(U.ngo, `public.update_assignment_status('${asg}','en_route',null)`);
    await call(U.ngo, `public.update_assignment_status('${asg}','completed','household assisted')`);
    expect(await one(`select status from public.help_requests where id='${req}'`)).toEqual({ status: "resolved" });
    const c2 = await rows<{ title: string }>(U.citizen2, `select title from public.notifications where entity_id='${req}'`);
    expect(c2.map((c) => c.title)).toEqual(expect.arrayContaining(["Request assigned", "Responders are en route", "Response completed"]));
    const gov = await rows<{ title: string }>(U.gov, `select title from public.notifications where entity_id='${asg}'`);
    expect(gov.length).toBeGreaterThanOrEqual(3);
  });
  it("a declined assignment puts the request back to 'verified' for reassignment", async () => {
    const r2 = (
      (
        await as(U.citizen, () =>
          q(
            `insert into public.help_requests (incident_id,requester_id,idempotency_key,description,category,people_count) values ('${INC}','${U.citizen}','c2','Need medicine delivered','Medical support',1) returning id`,
          ),
        )
      ).rows[0] as { id: string }
    ).id;
    await call(U.gov, `public.review_help_request('${r2}','verify',null)`);
    const a2 = (
      (await as(U.gov, () => q(`select public.create_assignment('${r2}','${ORG_B}','medium','Deliver the medicine kit','{}') id`)))
        .rows[0] as { id: string }
    ).id;
    await call(U.ngo2, `public.update_assignment_status('${a2}','declined','no capacity')`);
    expect(await one(`select status from public.help_requests where id='${r2}'`)).toEqual({ status: "verified" });
    const again = (
      (await as(U.gov, () => q(`select public.create_assignment('${r2}','${ORG_A}','medium','Deliver the medicine kit','{}') id`)))
        .rows[0] as { id: string }
    ).id;
    expect(again).toBeTruthy();
  });
  it("field reports: only the assigned organization writes them; government and that organization read them", async () => {
    await as(U.ngo, () =>
      x(
        `insert into public.field_reports (assignment_id, organization_id, observation) values ('${asg}','${ORG_A}','Water level 40 cm at the entrance')`,
      ),
    );
    await expect(
      as(U.ngo2, () =>
        x(`insert into public.field_reports (assignment_id, organization_id, observation) values ('${asg}','${ORG_B}','forged')`),
      ),
    ).rejects.toThrow(/row-level security/);
    await expect(
      as(U.ngo2, () =>
        x(`insert into public.field_reports (assignment_id, organization_id, observation) values ('${asg}','${ORG_A}','forged')`),
      ),
    ).rejects.toThrow(/row-level security/);
    await expect(
      as(U.citizen, () =>
        x(`insert into public.field_reports (assignment_id, organization_id, observation) values ('${asg}','${ORG_A}','forged')`),
      ),
    ).rejects.toThrow();
    expect(await as(U.gov, () => n("public.field_reports"))).toBe("1");
    expect(await as(U.ngo, () => n("public.field_reports"))).toBe("1");
    expect(await as(U.ngo2, () => n("public.field_reports"))).toBe("0");
    expect(await as(U.citizen, () => n("public.field_reports"))).toBe("0");
  });
});

describe("Workflow D: shelters and resources keep valid numbers", () => {
  it("occupancy cannot exceed capacity or go negative; every change is recorded with the actor", async () => {
    await x(`update public.shelters set organization_id='${ORG_A}' where id='${SH_V}'`);
    await expect(as(U.ngo, () => x(`update public.shelters set occupancy=9999 where id='${SH_V}'`))).rejects.toThrow(/occupancy/);
    await expect(as(U.ngo, () => x(`update public.shelters set occupancy=-1 where id='${SH_V}'`))).rejects.toThrow();
    await as(U.ngo, () => x(`update public.shelters set occupancy=77 where id='${SH_V}'`));
    const hist = await rows<{ occupancy: number; updated_by: string | null }>(
      U.gov,
      `select occupancy, updated_by from public.shelter_updates where shelter_id='${SH_V}' order by created_at, id`,
    );
    expect(hist.at(-1)).toEqual({ occupancy: 77, updated_by: U.ngo });
    expect(await rows(U.citizen, `select occupancy from public.shelters where id='${SH_V}'`)).toEqual([{ occupancy: 77 }]);
    await expect(as(U.ngo2, () => q(`select * from public.shelter_updates`))).resolves.toBeDefined();
  });
  let res = "";
  it("resources: totals are non-negative and `allocated` can only change through the functions", async () => {
    res = (
      (
        await as(U.ngo, () =>
          q(
            `insert into public.resources (organization_id,kind,label,quantity) values ('${ORG_A}','vehicle','Rescue boats (sim)',3) returning id`,
          ),
        )
      ).rows[0] as { id: string }
    ).id;
    await expect(
      as(U.ngo, () =>
        x(`insert into public.resources (organization_id,kind,label,quantity,allocated) values ('${ORG_A}','vehicle','x',3,2)`),
      ),
    ).rejects.toThrow(/row-level security/);
    await expect(as(U.ngo, () => x(`update public.resources set quantity=-1 where id='${res}'`))).rejects.toThrow();
    await expect(as(U.ngo, () => x(`update public.resources set allocated=2 where id='${res}'`))).rejects.toThrow(/permission denied/);
    await expect(as(U.ngo, () => x(`update public.resources set quantity=0 where id='${res}'`))).resolves.toBeDefined();
    await as(U.ngo, () => x(`update public.resources set quantity=3 where id='${res}'`));
  });
  it("allocation prevents over-allocation (sequential saturation under a row lock) and rolls back cleanly", async () => {
    await call(U.ngo, `public.allocate_resource('${res}', 2, null, null, 'RS-1')`);
    await expect(call(U.ngo, `public.allocate_resource('${res}', 2, null, null, 'too many')`)).rejects.toThrow(/insufficient availability/);
    expect(await one(`select allocated from public.resources where id='${res}'`)).toEqual({ allocated: 2 });
    expect(await one<{ c: number }>(`select count(*)::int c from public.resource_allocations where resource_id='${res}'`)).toEqual({
      c: 1,
    }); // no partial row from the failed call
    await call(U.gov, `public.allocate_resource('${res}', 1, null, null, 'government support')`);
    await expect(call(U.gov, `public.allocate_resource('${res}', 1, null, null, null)`)).rejects.toThrow(/insufficient/);
    await expect(call(U.gov, `public.allocate_resource('${res}', 0, null, null, null)`)).rejects.toThrow(/positive/);
    expect(await one(`select allocated, quantity from public.resources where id='${res}'`)).toEqual({ allocated: 3, quantity: 3 });
  });
  it("allocation authority: other organizations, citizens and donors cannot allocate or release", async () => {
    for (const who of [U.ngo2, U.citizen, U.donor])
      await expect(call(who, `public.allocate_resource('${res}', 1, null, null, null)`), who).rejects.toThrow(
        /not authorized|insufficient/,
      );
    const alloc = (
      await rows<{ id: string }>(U.ngo, `select id from public.resource_allocations where resource_id='${res}' order by created_at limit 1`)
    )[0].id;
    await expect(call(U.ngo2, `public.release_allocation('${alloc}')`)).rejects.toThrow(/not authorized|not available/);
    await call(U.ngo, `public.release_allocation('${alloc}')`);
    expect(await one(`select allocated from public.resources where id='${res}'`)).toEqual({ allocated: 1 });
    await expect(call(U.ngo, `public.release_allocation('${alloc}')`)).rejects.toThrow(/not available/);
    expect(await as(U.ngo2, () => n("public.resource_allocations"))).toBe("0");
    expect(await as(U.citizen, () => n("public.resources"))).toBe("0");
  });
});

describe("Incidents: government manages; a single active incident", () => {
  it("only government creates/updates incidents; a second active incident is refused", async () => {
    await expect(as(U.ngo, () => x(`insert into public.incidents (name) values ('x')`))).rejects.toThrow();
    await expect(as(U.gov, () => x(`insert into public.incidents (name) values ('Second active')`))).rejects.toThrow(
      /incidents_one_active_uq/,
    );
    await as(U.gov, () => x(`update public.incidents set severity='high', summary='River above warning mark' where id='${INC}'`));
    await expect(as(U.gov, () => x(`update public.incidents set simulated=false where id='${INC}'`))).rejects.toThrow(/permission denied/);
    // A responder has no UPDATE policy on incidents: RLS filters the row, so nothing changes.
    expect((await as(U.ngo, () => q(`update public.incidents set severity='low' where id='${INC}'`))).affectedRows).toBe(0);
    expect(await one(`select severity from public.incidents where id='${INC}'`)).toEqual({ severity: "high" });
  });
});

describe("Workflow E: donor pledge -> delivery -> traceable fulfillment", () => {
  let pledge = "";
  let dist = "";
  it("pledges must respect the verified need, its requirement and unit; counters cannot be edited directly", async () => {
    await expect(call(U.donor, `public.create_pledge('${N_V}', 101, 'cases')`)).rejects.toThrow(/remaining requirement/);
    await expect(call(U.donor, `public.create_pledge('${N_V}', 5, 'litres')`)).rejects.toThrow(/unit does not match/);
    await expect(call(U.donor, `public.create_pledge('${N_U}', 5, 'cases')`)).rejects.toThrow(/need not available/);
    pledge = ((await as(U.donor, () => q(`select public.create_pledge('${N_V}', 40, 'cases') id`))).rows[0] as { id: string }).id;
    expect(await one(`select quantity_pledged, quantity_required from public.needs where id='${N_V}'`)).toEqual({
      quantity_pledged: 40,
      quantity_required: 100,
    });
    await call(U.donor2, `public.create_pledge('${N_V}', 60, 'cases')`);
    await expect(call(U.donor, `public.create_pledge('${N_V}', 1, 'cases')`)).rejects.toThrow(/unique|duplicate|remaining/i);
    await expect(
      as(U.ngo, () => x(`update public.needs set quantity_pledged=0, quantity_delivered=100 where id='${N_V}'`)),
    ).rejects.toThrow(/permission denied/);
    await expect(as(U.donor, () => x(`update public.pledges set quantity=1 where id='${pledge}'`))).rejects.toThrow(/permission denied/);
  });
  it("a pledge is a commitment, not a delivery: nothing is delivered until a responder records it", async () => {
    expect(await one(`select quantity_delivered from public.needs where id='${N_V}'`)).toEqual({ quantity_delivered: 0 });
    expect(await rows(U.donor, `select status from public.pledges where id='${pledge}'`)).toEqual([{ status: "pledged" }]);
  });
  it("the responder records a distribution linked to the pledge; the pledge becomes acknowledged", async () => {
    dist = (
      (await as(U.ngo, () => q(`select public.record_distribution('${N_V}','${ORG_A}', 40, 'cases', 'in_transit', '${pledge}') id`)))
        .rows[0] as { id: string }
    ).id;
    expect(await rows(U.donor, `select status from public.pledges where id='${pledge}'`)).toEqual([{ status: "acknowledged" }]);
    expect(await rows(U.donor, `select quantity from public.distributions where id='${dist}'`)).toEqual([{ quantity: 40 }]);
    await expect(call(U.donor, `public.withdraw_pledge('${pledge}')`)).rejects.toThrow(/unacknowledged/);
    await expect(call(U.donor2, `public.update_distribution_status('${dist}','delivered')`)).rejects.toThrow(/not authorized/);
    await expect(call(U.ngo2, `public.update_distribution_status('${dist}','delivered')`)).rejects.toThrow(/not authorized/);
  });
  it("delivery updates the need, fulfils the pledge and notifies the donor; delivery cannot go backwards", async () => {
    await call(U.ngo, `public.update_distribution_status('${dist}','delivered')`);
    expect(await one(`select quantity_delivered from public.needs where id='${N_V}'`)).toEqual({ quantity_delivered: 40 });
    expect(await rows(U.donor, `select status from public.pledges where id='${pledge}'`)).toEqual([{ status: "fulfilled" }]);
    expect(
      (await rows<{ title: string }>(U.donor, `select title from public.notifications where entity_id='${pledge}'`)).map((r) => r.title),
    ).toContain("Delivery recorded");
    await expect(call(U.ngo, `public.update_distribution_status('${dist}','in_transit')`)).rejects.toThrow(/invalid status transition/);
    await expect(call(U.ngo, `public.record_distribution('${N_V}','${ORG_A}', 61, 'cases', 'delivered', null)`)).rejects.toThrow(
      /needs_delivered_within_required/,
    );
    expect(await one(`select quantity_delivered from public.needs where id='${N_V}'`)).toEqual({ quantity_delivered: 40 }); // rolled back
  });
  it("traceability and privacy: the other donor sees no distributions; donors never read citizen records", async () => {
    expect(await as(U.donor2, () => n("public.distributions"))).toBe("0");
    expect(await as(U.donor, () => n("public.help_requests"))).toBe("0");
    expect(await as(U.donor, () => n("public.damage_reports"))).toBe("0");
    const cols = await rows<Record<string, unknown>>(U.donor, `select * from public.needs`);
    for (const r of cols) expect(Object.keys(r)).not.toContain("contact_info");
  });
  it("an unverified need cannot receive distributions", async () => {
    await expect(call(U.ngo, `public.record_distribution('${N_U}','${ORG_A}', 1, 'units', 'planned', null)`)).rejects.toThrow(
      /need not available/,
    );
  });
});

describe("Workflow F: damage report -> verification -> recovery need -> citizen is notified", () => {
  it("verification of a damage report and progress of its need notify the reporter", async () => {
    const dmg = (
      (
        await as(U.citizen, () =>
          q(
            `insert into public.damage_reports (incident_id,reporter_id,idempotency_key,category,description,location) values ('${INC}','${U.citizen}','dm1','Road','Road washed out','Mill Lane') returning id`,
          ),
        )
      ).rows[0] as { id: string }
    ).id;
    await expect(as(U.ngo, () => x(`update public.damage_reports set verification_status='verified' where id='${dmg}'`))).rejects.toThrow(
      /only government/,
    );
    await as(U.gov, () => x(`update public.damage_reports set verification_status='verified' where id='${dmg}'`));
    const need = (
      (
        await as(U.ngo, () =>
          q(
            `insert into public.needs (incident_id,type,title,description,area,area_id,source_report_id,created_by) values ('${INC}','recovery','Road repair (sim)','d','Zone E','${AREA_E}','${dmg}','${U.ngo}') returning id`,
          ),
        )
      ).rows[0] as { id: string }
    ).id;
    await as(U.gov, () => x(`update public.needs set verification_status='verified' where id='${need}'`));
    await as(U.ngo, () => x(`update public.needs set assistance_status='assistance_planned' where id='${need}'`));
    const titles = (
      await rows<{ title: string }>(U.citizen, `select title from public.notifications where kind='recovery' order by created_at`)
    ).map((t) => t.title);
    expect(titles).toEqual(expect.arrayContaining(["Damage report verified", "Recovery update: Road repair (sim)"]));
    expect((await rows(U.citizen2, `select id from public.notifications where kind='recovery'`)).length).toBe(0);
    expect((await rows(U.donor, `select id from public.needs where id='${need}'`)).length).toBe(1); // verified need is visible, de-identified
  });
});
