import { describe, expect, it } from "vitest";
import { CITIZEN_NAV, DONOR_NAV, GOV_NAV, RESCUE_NAV } from "@/components/layouts/nav-config";
import { PORTAL_INFO, PORTALS, isPortal, portalPath } from "@/lib/routes";
import { ROLE_INFO } from "@/lib/roles";
import { routeExists } from "./helpers/routes";

const NAVS = { citizen: CITIZEN_NAV, government: GOV_NAV, rescue: RESCUE_NAV, donor: DONOR_NAV };

describe("navigation configuration", () => {
  it.each(Object.entries(NAVS))("%s: every nav item has a real route and stays inside its portal", (portal, items) => {
    for (const it of items) {
      expect(it.href.startsWith(`/${portal}`), it.href).toBe(true);
      expect(routeExists(it.href), `missing route for ${it.href}`).toBe(true);
      expect(it.href).not.toContain("prototype");
    }
  });
  it.each(Object.entries(NAVS))("%s: hrefs and labels are unique", (_p, items) => {
    expect(new Set(items.map((i) => i.href)).size).toBe(items.length);
    expect(new Set(items.map((i) => i.label)).size).toBe(items.length);
  });
  it("citizen has 13 nav entries and government 17 (35-page inventory + the Phase 6 access-approvals page + the Phase 10.1 Flood Map)", () => {
    expect(CITIZEN_NAV).toHaveLength(13);
    expect(GOV_NAV).toHaveLength(17);
  });
});

describe("portal routing helpers", () => {
  it("lists exactly four portals and maps each to a role", () => {
    expect(PORTALS).toEqual(["citizen", "government", "rescue", "donor"]);
    for (const p of PORTALS) expect(ROLE_INFO[PORTAL_INFO[p].role].path).toBe(p);
  });
  it("only citizen and government are implemented", () => {
    expect(PORTALS.filter((p) => PORTAL_INFO[p].implemented)).toEqual(["citizen", "government"]);
  });
  it("isPortal / portalPath", () => {
    expect(isPortal("citizen")).toBe(true);
    expect(isPortal("admin")).toBe(false);
    expect(portalPath("government", "/alerts")).toBe("/government/alerts");
  });
  it("route helper recognizes dynamic and missing routes", () => {
    expect(routeExists("/citizen/alerts/AL-101")).toBe(true);
    expect(routeExists("/government/rescue/RS-001")).toBe(true);
    expect(routeExists("/citizen/nope")).toBe(false);
  });
});
