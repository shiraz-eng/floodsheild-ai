// Browser authentication/authorization tests. Build in REAL mode (NEXT_PUBLIC_DEMO_MODE=false) and serve with `next start`:
//   $env:NEXT_PUBLIC_DEMO_MODE="false"; pnpm build; pnpm exec next start -p 3200
//   $env:E2E_BASE_URL="http://localhost:3200"; $env:E2E_AUTH_MODE="real"; pnpm exec playwright test tests/e2e/auth.spec.ts
// Live sign-in tests need Supabase env in .env.local, the demo accounts (pnpm seed:users) and E2E_DEMO_PASSWORD; otherwise they SKIP.
import { expect, test, type Page } from "@playwright/test";

const real = process.env.E2E_AUTH_MODE === "real";
const pw = process.env.E2E_DEMO_PASSWORD ?? process.env.DEMO_PASSWORD;
test.skip(!real, "real-mode build required (E2E_AUTH_MODE=real)");

const PORTALS = [
  "/citizen",
  "/citizen/alerts",
  "/government",
  "/government/reports",
  "/government/approvals",
  "/rescue",
  "/donor",
  "/account",
  "/account/access",
];

test.describe("signed-out access is blocked (server-enforced)", () => {
  for (const p of PORTALS) {
    test(`${p} redirects to sign-in and renders no portal content`, async ({ page }) => {
      await page.goto(p);
      await expect(page).toHaveURL(new RegExp(`/login\\?next=${encodeURIComponent(p).replace(/[%]/g, "%")}`));
      await expect(page.getByRole("heading", { name: "Sign in", level: 1 })).toBeVisible();
      await expect(page.getByRole("navigation", { name: "Primary" })).toHaveCount(0);
    });
  }
  test("a stale/expired session cookie goes to the session-expired page, not portal data", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "sb-expired-auth-token", value: "invalid", url: baseURL! }]);
    await page.goto("/citizen");
    await expect(page).toHaveURL(/\/session-expired\?next=/);
    await expect(page.getByRole("heading", { name: "Your session has expired" })).toBeVisible();
  });
  test("an unsafe next parameter is ignored by the sign-in form", async ({ page }) => {
    await page.goto("/login?next=https://evil.example/steal");
    await expect(page.locator("input[name=next]")).toHaveCount(0);
    await page.goto("/login?next=//evil.example");
    await expect(page.locator("input[name=next]")).toHaveCount(0);
    await page.goto("/login?next=/citizen/alerts");
    await expect(page.locator("input[name=next]")).toHaveValue("/citizen/alerts");
  });
  test("the old demo role links and demo banner are not available in real mode", async ({ page }) => {
    await page.goto("/citizen");
    await expect(page.getByText("Demo only")).toHaveCount(0);
  });
});

test.describe("authentication forms", () => {
  test("sign-in: labeled fields, password visibility toggle, keyboard order", async ({ page }) => {
    await page.goto("/login");
    const password = page.locator("input[name=password]");
    await expect(password).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Show password" }).click();
    await expect(password).toHaveAttribute("type", "text");
    await expect(page.getByRole("button", { name: "Hide password" })).toHaveAttribute("aria-pressed", "true");
    await page.getByLabel("Email").focus();
    await page.keyboard.press("Tab");
    await expect(password).toBeFocused();
    const outline = await password.evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outline).not.toBe("none");
  });
  test("sign-in with wrong credentials shows one generic error (no account enumeration)", async ({ page }) => {
    test.skip(!process.env.E2E_LIVE_AUTH, "contacts the Supabase dev project; set E2E_LIVE_AUTH=1");
    for (const email of ["nobody-here@demo.floodshield.test", "citizen@demo.floodshield.test"]) {
      await page.goto("/login");
      await page.getByLabel("Email").fill(email);
      await page.locator("input[name=password]").fill("definitely-wrong-password");
      await page.getByRole("button", { name: "Sign in" }).click();
      await expect(page.getByText("Sign-in failed. Check your email and password, or reset your password.")).toBeVisible();
    }
  });
  test("registration validates fields and offers only citizen and donor", async ({ page }) => {
    await page.goto("/register");
    await expect(page.getByRole("radio")).toHaveCount(2);
    await expect(page.getByRole("radio", { name: /Citizen/ })).toBeChecked();
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText(/Enter your name/)).toBeVisible();
    await expect(page.getByText("Enter your email address.")).toBeVisible();
    await page.getByLabel("Full name").fill("Test Person");
    await page.getByLabel("Email").fill("test.person@demo.floodshield.test");
    await page.locator("input[name=password]").fill("a long passphrase here");
    await page.locator("input[name=confirm]").fill("something else entirely");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText("Passwords do not match.")).toBeVisible();
  });
  test("forgot-password validates the email format", async ({ page }) => {
    await page.goto("/forgot-password");
    await page.getByLabel("Email").fill("not-an-email");
    await page.getByRole("button", { name: "Send reset link" }).click();
    await expect(page.getByText("Enter a valid email address.")).toBeVisible();
  });
  test("reset-password without a recovery session says the link expired", async ({ page }) => {
    await page.goto("/reset-password");
    await expect(page.getByRole("heading", { name: "Link expired" })).toBeVisible();
  });
  test("email callback with an invalid or missing code fails safely to sign-in", async ({ page }) => {
    await page.goto("/auth/callback?code=not-a-real-code&next=https://evil.example");
    await expect(page).toHaveURL(/\/login\?error=link/);
    await page.goto("/auth/callback");
    await expect(page).toHaveURL(/\/login\?error=link/);
  });
  test("verify-email and session-expired pages are informational", async ({ page }) => {
    await page.goto("/verify-email");
    await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
    await page.goto("/session-expired?next=https://evil.example");
    await expect(page.getByRole("link", { name: "Sign in again" })).toHaveAttribute("href", "/login");
  });
  test("auth pages have no horizontal overflow and a single h1", async ({ page }) => {
    for (const p of ["/login", "/register", "/forgot-password", "/verify-email", "/session-expired"]) {
      await page.goto(p);
      expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), p).toBe(false);
      await expect(page.locator("h1")).toHaveCount(1);
    }
  });
});

async function login(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.locator("input[name=password]").fill(pw!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 20_000 }); // let the sign-in finish before navigating
}

test.describe("live sign-in with the demo accounts (needs E2E_DEMO_PASSWORD and applied migrations)", () => {
  test.skip(!pw, "E2E_DEMO_PASSWORD not set");
  test("citizen: lands in the citizen portal, is denied the government portal, can sign out", async ({ page }) => {
    await login(page, "citizen@demo.floodshield.test");
    await expect(page).toHaveURL(/\/citizen$/);
    await expect(page.getByRole("heading", { name: "Your Safety Dashboard" })).toBeVisible();
    await page.goto("/government");
    await expect(page).toHaveURL(/\/account\/denied\?reason=wrong_portal/);
    await expect(page.getByText("Access denied", { exact: false }).first()).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Primary" })).toHaveCount(0);
    await page.goto("/government/approvals");
    await expect(page).toHaveURL(/\/account\/denied/);
    await page.goto("/account");
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login\?signedout=1/);
    await page.goto("/citizen");
    await expect(page).toHaveURL(/\/login\?next=/);
  });
  test("government coordinator: reaches government pages and the approvals page; not the citizen portal", async ({ page }) => {
    await login(page, "government@demo.floodshield.test");
    await page.goto("/government");
    await expect(page.getByRole("heading", { name: "Emergency Command Center" })).toBeVisible();
    await page.goto("/government/approvals");
    await expect(page.getByRole("heading", { name: "Access approvals" })).toBeVisible();
    await page.goto("/citizen");
    await expect(page).toHaveURL(/\/account\/denied\?reason=wrong_portal/);
  });
  test("rescue/NGO and donor: reach only their own portal; approvals are not available", async ({ page }) => {
    await login(page, "ngo@demo.floodshield.test");
    await page.goto("/rescue");
    await expect(page.getByRole("heading", { name: "Rescue/NGO Portal", level: 1 })).toBeVisible();
    await page.goto("/government/reports");
    await expect(page).toHaveURL(/\/account\/denied/);
    await page.context().clearCookies();
    await login(page, "donor@demo.floodshield.test");
    await page.goto("/donor");
    await expect(page.getByRole("heading", { name: "Donor Portal", level: 1 })).toBeVisible();
    await page.goto("/citizen/requests");
    await expect(page).toHaveURL(/\/account\/denied/);
  });
  test("the browser Back button after sign-out does not reveal protected pages", async ({ page }) => {
    await login(page, "citizen@demo.floodshield.test");
    await page.goto("/citizen/alerts");
    await page.goto("/account");
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.goBack();
    await page.reload();
    await expect(page).toHaveURL(/\/(login|session-expired)/);
  });
});
