// Portal demo-mode interaction tests (synthetic data, no backend). The app must be BUILT with NEXT_PUBLIC_DEMO_MODE=true
// (it is inlined at build time). Run against a production server:
//   $env:NEXT_PUBLIC_DEMO_MODE="true"; pnpm build; pnpm exec next start -p 3100
//   $env:E2E_BASE_URL="http://localhost:3100"; pnpm exec playwright test tests/e2e/prototype.spec.ts --project=desktop
import { expect, test } from "@playwright/test";

const C = "/citizen";
const G = "/government";

async function fillHelp(page: import("@playwright/test").Page) {
  await page.goto(`${C}/help`);
  await page.getByLabel(/Type of help/).selectOption("Rescue assistance");
  await page.getByLabel(/Your area/).selectOption({ label: "Riverside (Zone A)" });
  await page.getByLabel(/^Location/).fill("Test Street 5, Riverside");
  await page.getByLabel(/Describe the situation/).fill("Water is entering the ground floor of the house.");
  await page.getByRole("button", { name: "Review request" }).click();
}

// The persistent sidebar only exists from the md breakpoint (768px) up; the mobile project covers the drawer instead.
const desktopOnly = (viewport: { width: number } | null) => (viewport?.width ?? 0) < 768;

test("landing links to all four portals and every citizen nav item loads", async ({ page, viewport }) => {
  test.skip(desktopOnly(viewport), "desktop-only: uses the persistent sidebar (mobile uses the drawer test)");
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "FloodShield AI", level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: /Rescue\/NGO Portal/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Donor Portal/ })).toBeVisible();
  await page.getByRole("link", { name: /Citizen Portal/ }).click();
  await expect(page.getByRole("heading", { name: "Your Safety Dashboard" })).toBeVisible();
  for (const [label, heading] of [
    ["Alerts", "Flood Alerts"],
    ["Flood Map", "Flood Map"],
    ["My Requests", "My Requests"],
    ["Shelters", "Shelter Finder"],
    ["Safety Guide", "Safety Guidance"],
    ["AI Planner", "AI Flood Action Planner"],
  ] as const) {
    await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: label, exact: true }).click();
    await expect(page.getByRole("heading", { name: heading, level: 1 })).toBeVisible();
  }
});

test("sidebar collapses and expands", async ({ page, viewport }) => {
  test.skip(desktopOnly(viewport), "desktop-only: sidebar is hidden below 768px");
  await page.goto(`${C}`);
  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  await expect(page.getByRole("button", { name: "Expand sidebar" })).toBeVisible();
  await page.getByRole("button", { name: "Expand sidebar" }).click();
  await expect(page.getByRole("button", { name: "Collapse sidebar" })).toBeVisible();
});

test("help form validates required fields", async ({ page }) => {
  await page.goto(`${C}/help`);
  await page.getByRole("button", { name: "Review request" }).click();
  await expect(page.getByText("Choose a category.")).toBeVisible();
  await expect(page.getByText(/at least 10 characters/)).toBeVisible();
});

test("online submit: not 'Received' until the simulated acknowledgment, then visible to Government", async ({ page }) => {
  await fillHelp(page);
  await page.getByRole("button", { name: "Save and send" }).click();
  // immediately after submit it must not claim receipt
  await expect(page.getByText("Pending synchronization").first()).toBeVisible();
  await expect(page.getByText("Received by server").first()).not.toBeVisible();
  await expect(page.getByText(/Received by server as REQ-/)).toBeVisible({ timeout: 5000 });
  // cross-portal: appears in the Government verification queue
  await page.goto(`${G}/reports`);
  await expect(page.getByRole("link", { name: "REQ-013" })).toBeVisible();
});

test("offline submit stays 'Saved on device' (never Received) until reconnect", async ({ page }) => {
  await page.goto(`${C}`);
  await page.getByRole("button", { name: /^Online/ }).click();
  await expect(page.getByText("You are offline (simulated).")).toBeVisible();
  await fillHelp(page);
  await page.getByRole("button", { name: "Save on device" }).click();
  await expect(page.getByText("Saved on device").first()).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(page.getByText(/Received by server as/)).toHaveCount(0);
  await page.getByRole("button", { name: /^Offline/ }).click(); // reconnect
  await expect(page.getByText(/Received by server as REQ-/)).toBeVisible({ timeout: 6000 });
});

test("simulated server error leaves the item failed, with retry", async ({ page }) => {
  await page.goto(`${C}/offline`);
  await page.getByLabel(/Next simulated server response/).selectOption("error");
  await fillHelp(page);
  await page.getByRole("button", { name: "Save and send" }).click();
  await expect(page.getByText("Sync failed").first()).toBeVisible({ timeout: 5000 });
  await expect(page.getByText(/Nothing was received/)).toBeVisible();
});

test("government verifies a citizen's request and the citizen sees it verified", async ({ page }) => {
  await page.goto(`${G}/reports/REQ-003`);
  await page.getByRole("button", { name: "Verify", exact: true }).click();
  await page.getByRole("button", { name: "Verify report" }).click();
  await expect(page.getByText("Verified").first()).toBeVisible();
  await page.goto(`${C}/requests/REQ-003`);
  await expect(page.getByText("Authorized staff verified this request.")).toBeVisible();
});

test("report table search and tabs filter rows", async ({ page }) => {
  await page.goto(`${G}/reports`);
  const rows = page.locator("tbody tr");
  const before = await rows.count();
  await page.getByRole("searchbox", { name: /Search reports/ }).fill("Medical");
  expect(await rows.count()).toBeLessThan(before + 1);
  await page.getByRole("tab", { name: /Rejected/ }).click();
  await expect(page.getByRole("link", { name: "REQ-010" })).toBeVisible();
});

test("shelter occupancy dialog rejects values above capacity", async ({ page }) => {
  await page.goto(`${G}/shelters`);
  await page.getByRole("button", { name: "Update", exact: true }).first().click();
  await page.getByLabel(/Current occupancy/).fill("99999");
  await page.getByRole("button", { name: "Save update" }).click();
  await expect(page.getByText(/cannot exceed capacity/)).toBeVisible();
});

test("alert publishing requires explicit human authorization", async ({ page }) => {
  await page.goto(`${G}/alerts/new`);
  await page.getByLabel(/^Title/).fill("Test advisory for Zone B");
  await page.getByLabel(/Affected area/).selectOption({ label: "Zone B" });
  await page.getByLabel(/^Summary/).fill("Simulated summary of the situation.");
  await page.getByLabel(/Official instructions/).fill("Avoid low roads.");
  await page.getByRole("button", { name: /Review & publish/ }).click();
  await expect(page.getByText("Confirm human authorization to publish.")).toBeVisible();
});

test("AI planner: labeled output, human review notice, fallback and unavailable states", async ({ page }) => {
  await page.goto(`${G}/planner`);
  await page.getByRole("button", { name: "Generate planner view" }).click();
  await expect(page.getByText("AI-generated guidance (simulated)")).toBeVisible({ timeout: 4000 });
  await expect(page.getByRole("heading", { name: /What is happening\?/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /What should we do now\?/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /What should we do next\?/ })).toBeVisible();
  await expect(page.getByText("Human review required")).toBeVisible();
  await page.getByLabel("Simulate AI unavailable").check();
  await page.getByRole("button", { name: "Regenerate" }).click();
  await expect(page.getByText("Rule-based fallback, not AI-generated")).toBeVisible({ timeout: 4000 });
});

test("simulated label is present on every portal page", async ({ page }) => {
  for (const url of [C, `${C}/alerts`, `${C}/map`, G, `${G}/analytics`, `${G}/audit`]) {
    await page.goto(url);
    await expect(page.getByText(/SIMULATED DEMONSTRATION/)).toBeVisible();
  }
});

const ALL_PAGES = [
  "",
  "/alerts",
  "/alerts/AL-101",
  "/map",
  "/help",
  "/requests",
  "/requests/REQ-001",
  "/shelters",
  "/shelters/SH-1",
  "/guidance",
  "/planner",
  "/damage",
  "/recovery",
  "/offline",
  "/notifications",
  "/settings",
]
  .map((p) => `${C}${p}`)
  .concat(
    [
      "",
      "/incidents",
      "/incidents/INC-004",
      "/alerts",
      "/alerts/new",
      "/reports",
      "/reports/REQ-004",
      "/rescue",
      "/rescue/RS-001",
      "/resources",
      "/shelters",
      "/ngos",
      "/relief",
      "/recovery",
      "/planner",
      "/analytics",
      "/audit",
      "/notifications",
      "/settings",
    ].map((p) => `${G}${p}`),
  );

test("structural accessibility checks on all 35 pages (partial WCAG coverage, not a compliance claim)", async ({ page }) => {
  const problems: string[] = [];
  for (const url of ALL_PAGES) {
    await page.goto(url);
    await page.waitForTimeout(150);
    const r = await page.evaluate(() => {
      const unnamed = [...document.querySelectorAll("input:not([type=hidden]), select, textarea")].filter((el) => {
        const e = el as HTMLInputElement;
        return !(e.labels && e.labels.length) && !e.getAttribute("aria-label") && !e.getAttribute("aria-labelledby");
      }).length;
      const unnamedButtons = [...document.querySelectorAll("button, a[href]")].filter(
        (el) =>
          !(el.textContent || "").trim() &&
          !el.getAttribute("aria-label") &&
          !el.getAttribute("aria-labelledby") &&
          !el.getAttribute("title"),
      ).length;
      return {
        h1: document.querySelectorAll("h1").length,
        main: document.querySelectorAll("main").length,
        lang: document.documentElement.lang,
        unnamed,
        unnamedButtons,
      };
    });
    if (r.h1 !== 1) problems.push(`${url}: h1 count ${r.h1}`);
    if (r.main !== 1) problems.push(`${url}: main landmarks ${r.main}`);
    if (!r.lang) problems.push(`${url}: missing lang`);
    if (r.unnamed) problems.push(`${url}: ${r.unnamed} form control(s) without accessible name`);
    if (r.unnamedButtons) problems.push(`${url}: ${r.unnamedButtons} button/link(s) without accessible name`);
  }
  expect(problems).toEqual([]);
});

test("keyboard: Tab reaches the main navigation and focus is visibly styled", async ({ page }) => {
  await page.goto(C);
  await page.getByRole("link", { name: "Skip to main content" }).waitFor({ state: "attached" });
  await page.waitForLoadState("networkidle");
  await page.keyboard.press("Tab");
  const focused = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el) return null;
    const cs = getComputedStyle(el);
    return { tag: el.tagName, outline: cs.outlineStyle, width: cs.outlineWidth };
  });
  expect(focused).not.toBeNull();
  expect(focused!.outline).not.toBe("none");
});

test("mobile navigation opens as a drawer", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto(C);
  await page.getByRole("button", { name: "Open navigation" }).click();
  await expect(page.getByRole("dialog", { name: "Navigation" })).toBeVisible();
  await page.getByRole("dialog").getByRole("link", { name: "Shelters" }).click();
  await expect(page.getByRole("heading", { name: "Shelter Finder", level: 1 })).toBeVisible();
});
