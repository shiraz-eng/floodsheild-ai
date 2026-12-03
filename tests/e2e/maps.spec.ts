// Map browser tests (demo-mode build, synthetic data). Run: E2E_BASE_URL=http://localhost:3000 pnpm exec playwright test tests/e2e/maps.spec.ts
// The success-path test needs outbound HTTPS to tile.openstreetmap.org; the failure-path test blocks it on purpose.
import { expect, test, type Page } from "@playwright/test";

const open = async (page: Page, path: string) => {
  await page.goto(path);
  await expect(page.locator(".leaflet-container")).toBeVisible();
};

test("real basemap: OSM tiles are requested and rendered, attribution and boundaries are shown", async ({ page }, info) => {
  const tileHosts = new Set<string>();
  page.on("request", (r) => {
    if (/\/\d+\/\d+\/\d+\.png/.test(r.url())) tileHosts.add(new URL(r.url()).host);
  });
  await open(page, "/citizen/map");
  await expect.poll(() => tileHosts.size, { timeout: 15_000 }).toBeGreaterThan(0);
  expect([...tileHosts]).toEqual(["tile.openstreetmap.org"]);
  await expect(page.locator(".leaflet-tile-loaded").first()).toBeVisible({ timeout: 15_000 });
  await expect(page.locator(".leaflet-control-attribution")).toContainText("OpenStreetMap");
  await expect(page.getByText(/OCHA \/ WFP SDI via HDX \(CC BY-IGO\)/)).toBeVisible();
  await expect(page.getByText(/Simulated scenario data · real Pakistan geography/)).toBeVisible();
  await expect.poll(() => page.locator(".leaflet-overlay-pane path").count(), { timeout: 10_000 }).toBeGreaterThan(5); // provinces + zones
  await page.waitForTimeout(1500); // let tiles finish painting for the screenshot
  const dir = info.project.name === "mobile" ? "mobile" : "citizen";
  await page.screenshot({ path: `design/screenshots/maps/${dir}/citizen-map-${info.project.name}.png`, fullPage: false });
});

test("province/district filters and search move the map and keep controls consistent", async ({ page }) => {
  await open(page, "/citizen/map");
  await page.getByLabel("Province filter").selectOption({ label: "Sindh" });
  await expect(page.getByLabel("District filter").locator("option")).not.toHaveCount(1);
  await page.getByLabel("Search province or district").fill("Sukkur");
  await page
    .getByRole("option", { name: /Sukkur/ })
    .first()
    .click();
  await expect(page.getByLabel("District filter")).not.toHaveValue("");
  await expect(page.getByLabel("Boundary layer")).toHaveValue("districts");
  await page.getByRole("button", { name: "Reset to Pakistan view" }).click();
  await expect(page.getByLabel("District filter")).toHaveValue("");
});

test("layer toggles hide markers; list view offers the same records", async ({ page }) => {
  await open(page, "/citizen/map");
  await expect.poll(() => page.locator(".leaflet-marker-icon").count()).toBeGreaterThan(0);
  await page.getByLabel("Shelters", { exact: true }).uncheck();
  await expect(page.locator(".leaflet-marker-icon")).toHaveCount(0);
  await page.getByLabel("Shelters", { exact: true }).check();
  await page.getByRole("button", { name: /^List$/ }).click();
  await expect(page.getByRole("table")).toContainText("Shelter");
  await expect(page.getByRole("table")).toContainText("simulated");
});

test("tile provider failure shows an honest message, not a safety claim", async ({ page }) => {
  await page.route(/tile\.openstreetmap\.org/, (r) => r.abort());
  await open(page, "/citizen/map");
  await expect(page.getByText("Basemap tiles could not be loaded")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/says nothing about flood risk/)).toBeVisible();
  await expect(page.getByRole("button", { name: /^List$/ })).toBeVisible(); // list alternative still works
});

test("boundary dataset failure degrades gracefully", async ({ page }) => {
  await page.route(/pak-(provinces|districts)\.geojson/, (r) => r.abort());
  await open(page, "/citizen/map");
  await expect(page.getByText("Boundary data could not be loaded")).toBeVisible();
});

test("government incident map and overview use the real map with simulated labels", async ({ page }, info) => {
  await open(page, "/government");
  await expect(page.getByText(/Simulated scenario data/).first()).toBeVisible();
  await page.waitForTimeout(1500);
  if (info.project.name === "desktop")
    await page.screenshot({ path: "design/screenshots/maps/government/government-overview-desktop.png" });
  await open(page, "/government/incidents/INC-003");
  await page.waitForTimeout(1500);
  await page.screenshot({
    path: `design/screenshots/maps/${info.project.name === "mobile" ? "mobile" : "government"}/government-incident-${info.project.name}.png`,
  });
});

for (const [role, path, dir] of [
  ["government", "/government/map", "government"],
  ["rescue", "/rescue/map", "ngo"],
  ["donor", "/donor/map", "donor"],
] as const) {
  test(`${role} map renders with the real basemap, simulated labelling and a screenshot`, async ({ page }, info) => {
    await open(page, path);
    await expect(page.getByText(/Simulated scenario data · real Pakistan geography/)).toBeVisible();
    await expect(page.locator(".leaflet-control-attribution")).toContainText("OpenStreetMap");
    await expect(page.locator(".leaflet-tile-loaded").first()).toBeVisible({ timeout: 15_000 });
    await page.waitForTimeout(1500);
    const folder = info.project.name === "mobile" ? "mobile" : dir;
    await page.screenshot({ path: `design/screenshots/maps/${folder}/${role}-map-${info.project.name}.png` });
  });
}
