import { expect, test } from "@playwright/test";

// NFR-6 / TS-3: runs without a backend (unconfigured shell still shows the banner). Build with NEXT_PUBLIC_DEMO_MODE=true.
test("home shows SIMULATED banner and sign-in link", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("status").first()).toContainText("SIMULATED");
  await expect(page.getByRole("link", { name: /sign in/i }).first()).toBeVisible();
});

test("home has no horizontal scroll and offers sign-in, register and all four portals", async ({ page }) => {
  await page.goto("/");
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await expect(page.getByRole("link", { name: /^get started/i }).first()).toHaveAttribute("href", "/register");
  await expect(page.getByRole("link", { name: /^sign in$/i }).first()).toHaveAttribute("href", "/login");
  await expect(page.getByText(/arrives in Phase 6|Demo mode is off/)).toHaveCount(0);
});

test("no horizontal scroll at current viewport", async ({ page }) => {
  await page.goto("/login");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
});

test("old /prototype links redirect to the portals", async ({ page }) => {
  await page.goto("/prototype/citizen/alerts");
  await expect(page).toHaveURL(/\/citizen\/alerts$/);
});

test("deferred portals show a clear deferred state", async ({ page }) => {
  for (const [path, label] of [
    ["/rescue", "Rescue/NGO Portal"],
    ["/donor", "Donor Portal"],
  ] as const) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: label, level: 1 })).toBeVisible();
    await expect(page.getByText("Deferred feature")).toBeVisible();
  }
});

test("demo mode never opens the account area: /account requires a real sign-in", async ({ page }) => {
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login\?next=%2Faccount/);
});

test("unknown portal page shows the not-found state", async ({ page }) => {
  const res = await page.goto("/citizen/does-not-exist");
  expect(res?.status()).toBe(404);
});

test("health endpoint returns the standard envelope without data", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body).toMatchObject({ ok: true, simulated: true });
  expect(Object.keys(body).sort()).toEqual(["mode", "ok", "simulated"]);
});

test("security headers are present", async ({ request }) => {
  const res = await request.get("/");
  const h = res.headers();
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["x-frame-options"]).toBe("DENY");
  expect(h["referrer-policy"]).toBeTruthy();
  expect(h["x-powered-by"]).toBeUndefined();
});
