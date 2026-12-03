// Captures one full-page screenshot per prototype page (desktop 1440 + mobile 375) and checks, at 5 viewports,
// for horizontal overflow and browser console errors. Run against a production server:
//   pnpm exec next start -p 3100   then   pnpm capture:prototype
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const BASE = process.env.PROTO_BASE_URL ?? "http://localhost:3100";
const OUT = path.join(import.meta.dirname, "../design/screenshots");
const WIDTHS = [375, 768, 1280, 1440, 1920];

const CITIZEN = [
  ["01-dashboard", ""],
  ["02-alerts", "/alerts"],
  ["03-alert-details", "/alerts/AL-101"],
  ["04-flood-map", "/map"],
  ["05-help-request", "/help"],
  ["06-my-requests", "/requests"],
  ["07-request-details", "/requests/REQ-001"],
  ["08-shelter-finder", "/shelters"],
  ["09-shelter-details", "/shelters/SH-1"],
  ["10-safety-guidance", "/guidance"],
  ["11-ai-planner", "/planner"],
  ["12-damage-report", "/damage"],
  ["13-recovery", "/recovery"],
  ["14-offline-queue", "/offline"],
  ["15-notifications", "/notifications"],
  ["16-settings", "/settings"],
] as const;
const GOV = [
  ["01-command-center", ""],
  ["02-incidents", "/incidents"],
  ["03-incident-details", "/incidents/INC-004"],
  ["04-alerts", "/alerts"],
  ["05-create-alert", "/alerts/new"],
  ["06-report-verification", "/reports"],
  ["07-report-details", "/reports/REQ-004"],
  ["08-rescue-coordination", "/rescue"],
  ["09-assignment-details", "/rescue/RS-001"],
  ["10-resources", "/resources"],
  ["11-shelters", "/shelters"],
  ["12-ngo-coordination", "/ngos"],
  ["13-relief-distribution", "/relief"],
  ["14-recovery", "/recovery"],
  ["15-ai-planner", "/planner"],
  ["16-analytics", "/analytics"],
  ["17-audit-logs", "/audit"],
  ["18-notifications", "/notifications"],
  ["19-settings", "/settings"],
] as const;

const browser = await chromium.launch();
const results: Record<string, unknown>[] = [];

for (const [portal, list] of [
  ["citizen", CITIZEN],
  ["government", GOV],
] as const) {
  mkdirSync(path.join(OUT, portal, "mobile"), { recursive: true });
  for (const [name, sub] of list) {
    const url = `${BASE}/${portal}${sub}`;
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 200));
    });
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message.slice(0, 200)}`));
    const resp = await page.goto(url, { waitUntil: "networkidle" });
    await page.waitForTimeout(900); // map + charts settle
    // Planner pages: capture the generated state (three sections, evidence, labels), not the idle state.
    if (name.includes("planner")) {
      await page.getByRole("button", { name: "Generate planner view" }).click();
      await page.getByText(/AI-generated guidance \(simulated\)/).waitFor({ timeout: 5000 });
    }
    const overflow: Record<number, boolean> = {};
    for (const w of WIDTHS) {
      await page.setViewportSize({ width: w, height: 900 });
      await page.waitForTimeout(250);
      overflow[w] = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
      if (w === 375) await page.screenshot({ path: path.join(OUT, portal, "mobile", `${name}.png`), fullPage: true });
      if (w === 1440) await page.screenshot({ path: path.join(OUT, portal, `${name}.png`), fullPage: true });
    }
    const h1 = await page
      .locator("h1")
      .first()
      .textContent()
      .catch(() => null);
    results.push({
      portal,
      name,
      url,
      status: resp?.status(),
      h1,
      overflowAt: Object.entries(overflow)
        .filter(([, v]) => v)
        .map(([k]) => Number(k)),
      consoleErrors: errors,
    });
    await ctx.close();
  }
}
await browser.close();
writeFileSync(path.join(OUT, "capture-report.json"), JSON.stringify(results, null, 2));
const bad = results.filter((r) => (r.overflowAt as number[]).length || (r.consoleErrors as string[]).length || r.status !== 200);
console.log(`captured ${results.length} pages; ${bad.length} with problems`);
for (const b of bad) console.log(JSON.stringify(b));
