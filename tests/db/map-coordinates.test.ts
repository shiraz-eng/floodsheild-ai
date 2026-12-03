// Phase 10.1 geographic data: migration 0011 constraints and that coordinates do not widen any existing visibility. Synthetic data only.
import { beforeAll, describe, expect, it } from "vitest";
import { INC, N_V, SH_V, U, makeDb } from "./helpers";

let h: Awaited<ReturnType<typeof makeDb>>;
beforeAll(async () => {
  h = await makeDb();
});
const x = (s: string) => h.db.exec(s);
const as = <T>(u: string, fn: () => Promise<T>) => h.as(u, fn);
const rejects = async (s: string) => {
  let failed = false;
  try {
    await x(s);
  } catch {
    failed = true;
  }
  return failed;
};

describe("0011 coordinate constraints", () => {
  it("accepts a point inside Pakistan and rejects points outside it", async () => {
    await x(`update public.shelters set latitude=27.705, longitude=68.857, district_code='PK0104' where id='${SH_V}'`);
    expect(await rejects(`update public.shelters set latitude=51.5, longitude=-0.12 where id='${SH_V}'`)).toBe(true);
    expect(await rejects(`update public.shelters set latitude=91, longitude=68 where id='${SH_V}'`)).toBe(true);
  });
  it("requires latitude and longitude together", async () => {
    expect(await rejects(`update public.shelters set latitude=27.7, longitude=null where id='${SH_V}'`)).toBe(true);
  });
  it("rejects malformed province/district codes", async () => {
    expect(await rejects(`update public.shelters set district_code='Sukkur' where id='${SH_V}'`)).toBe(true);
    expect(await rejects(`update public.alerts set province_code='PK9' where incident_id='${INC}'`)).toBe(true);
  });
  it("needs carry a district code only (no coordinate columns, donor-safe)", async () => {
    const r = await h.db.query(
      `select column_name from information_schema.columns where table_name='needs' and column_name in ('latitude','longitude')`,
    );
    expect(r.rows).toEqual([]);
    await x(`update public.needs set district_code='PK0104' where id='${N_V}'`);
  });
  it("affected_areas.geojson must be a Polygon or MultiPolygon for new writes", async () => {
    expect(
      await rejects(
        `insert into public.affected_areas (incident_id,name,geojson) values ('${INC}','bad','{"type":"Point","coordinates":[68,27]}'::jsonb)`,
      ),
    ).toBe(true);
    expect(
      await rejects(
        `insert into public.affected_areas (incident_id,name,geojson) values ('${INC}','ok (sim)','{"type":"Polygon","coordinates":[[[68,27],[68.1,27],[68.1,27.1],[68,27]]]}'::jsonb)`,
      ),
    ).toBe(false);
  });
});

describe("coordinates do not widen visibility", () => {
  it("a private help-request position stays visible only to its owner and government", async () => {
    await x(`update public.help_requests set latitude=27.71, longitude=68.86, district_code='PK0104' where requester_id='${U.citizen}'`);
    const sel = `select count(*)::text c from public.help_requests where latitude is not null`;
    const n = async (u: string) => (await as(u, async () => (await h.db.query<{ c: string }>(sel)).rows[0].c)) as string;
    expect(await n(U.citizen)).toBe("1");
    expect(await n(U.citizen2)).toBe("0");
    expect(await n(U.donor)).toBe("0");
    expect(await n(U.ngo)).toBe("0");
    expect(await n(U.gov)).toBe("1");
  });
  it("donors and citizens still cannot read an unverified shelter, with or without coordinates", async () => {
    await x(`update public.shelters set latitude=27.5, longitude=68.2 where verification_status <> 'verified'`);
    const sel = `select count(*)::text c from public.shelters where latitude is not null`;
    const n = async (u: string) => (await as(u, async () => (await h.db.query<{ c: string }>(sel)).rows[0].c)) as string;
    expect(await n(U.donor)).toBe("1");
    expect(await n(U.citizen)).toBe("1");
  });
});
