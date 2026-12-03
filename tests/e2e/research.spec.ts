import { expect, test } from "@playwright/test";
import { POSTS } from "../../src/content/research";

// Public research notes: no backend or sign-in needed.
test("research index lists every note and has no horizontal scroll", async ({ page }) => {
  await page.goto("/research");
  await expect(page.getByRole("heading", { name: "Research behind FloodShield AI", level: 1 })).toBeVisible();
  await expect(page.getByRole("note").first()).toContainText("not a systematic");
  for (const p of POSTS) {
    await expect(page.getByRole("link", { name: new RegExp(p.title.slice(0, 30)) }).first()).toBeVisible();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
});

test("every research note renders with its sources and fits the viewport", async ({ page }) => {
  for (const p of POSTS) {
    const res = await page.goto(`/research/${p.slug}`);
    expect(res?.status(), p.slug).toBe(200);
    await expect(page.getByRole("heading", { name: p.title, level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Sources", level: 2 })).toBeVisible();
    await expect(page.locator("#sources ~ ol a[href^='https://']").first()).toHaveAttribute("rel", /noopener/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), p.slug).toBe(false);
  }
});

test("landing links to the research section", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Research", level: 2 })).toBeVisible();
  await expect(page.getByRole("link", { name: /all research notes/i })).toHaveAttribute("href", "/research");
});

// With Cache Components, the first request to an unlisted slug can return HTTP 200 while a repeat returns 404 (Next ISR behaviour),
// so assert the not-found page and its noindex tag rather than the status code.
test("an unknown research note shows the not-found page and is not indexable", async ({ page }) => {
  await page.goto("/research/does-not-exist");
  await expect(page.getByRole("heading", { name: "Page not found", level: 1 })).toBeVisible();
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
});
