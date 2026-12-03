// Verifies role isolation (TS-5, TS-6, FR-5, FR-10) against the real migration SQL (all migrations)
// using PGlite (WASM Postgres). All data is synthetic/simulated.
import { beforeAll, describe, expect, it } from "vitest";
import { INC, N_U, N_V, SH_U, U, makeDb } from "./helpers";

let h: Awaited<ReturnType<typeof makeDb>>;
beforeAll(async () => {
  h = await makeDb();
});
const count = (s: string) => h.count(s);
const as = <T>(u: string, fn: () => Promise<T>) => h.as(u, fn);
const db = () => h.db;

describe("RLS role isolation", () => {
  it("TS-5: citizen sees only own help requests", async () => {
    expect(await as(U.citizen, () => count("public.help_requests"))).toBe("1");
  });
  it("TS-5: donor cannot read help requests or damage reports (PII)", async () => {
    expect(await as(U.donor, () => count("public.help_requests"))).toBe("0");
    expect(await as(U.donor, () => count("public.damage_reports"))).toBe("0");
  });
  it("FR-3/TS-5: government sees all help requests; a responder sees none until it accepts an assignment", async () => {
    expect(await as(U.ngo, () => count("public.help_requests"))).toBe("0");
    expect(await as(U.gov, () => count("public.help_requests"))).toBe("2");
  });
  it("TS-6: citizen/donor see only verified shelters; NGO sees all", async () => {
    expect(await as(U.citizen, () => count("public.shelters"))).toBe("1");
    expect(await as(U.donor, () => count("public.shelters"))).toBe("1");
    expect(await as(U.ngo, () => count("public.shelters"))).toBe("2");
  });
  it("FR-2: citizen sees published alerts only; government sees drafts too", async () => {
    expect(await as(U.citizen, () => count("public.alerts"))).toBe("1");
    expect(await as(U.gov, () => count("public.alerts"))).toBe("2");
  });
  it("FR-2: citizen cannot create alerts", async () => {
    await expect(
      as(U.citizen, () =>
        db().exec(`insert into public.alerts (incident_id,title,body,location,source) values ('${INC}','x','x','x','x')`),
      ),
    ).rejects.toThrow();
  });
  it("TS-2: only government may verify; NGO attempt is rejected", async () => {
    await expect(
      as(U.ngo, () => db().exec(`update public.shelters set verification_status='verified' where id='${SH_U}'`)),
    ).rejects.toThrow(/only government/);
    await as(U.gov, () => db().exec(`update public.shelters set verification_status='verified' where id='${SH_U}'`));
    await db().exec(`update public.shelters set verification_status='unverified' where id='${SH_U}'`);
  });
  it("FR-5/FR-10e: donor can pledge to a verified need, not an unverified one", async () => {
    await as(U.donor, () => db().query(`select public.create_pledge('${N_V}', 1, 'units')`));
    await expect(as(U.donor, () => db().query(`select public.create_pledge('${N_U}', 1, 'units')`))).rejects.toThrow();
  });
  it("FR-5: donor sees only verified needs; citizen cannot pledge", async () => {
    expect(await as(U.donor, () => count("public.needs"))).toBe("1");
    await expect(as(U.citizen, () => db().query(`select public.create_pledge('${N_V}', 1, 'units')`))).rejects.toThrow();
  });
  it("OF-3: duplicate idempotency key creates no second request", async () => {
    await expect(
      as(U.citizen, () =>
        db().exec(
          `insert into public.help_requests (incident_id,requester_id,idempotency_key,description) values ('${INC}','${U.citizen}','k1','dup')`,
        ),
      ),
    ).rejects.toThrow();
    expect(await count("public.help_requests")).toBe("2");
  });
  it("citizen cannot read another citizen's contact info", async () => {
    const r = await as(U.citizen, () => db().query<{ contact_info: string }>(`select contact_info from public.help_requests`));
    expect(r.rows.map((x) => x.contact_info)).toEqual(["sim-contact-A"]);
  });
});
