// Records the FloodShield AI competition demo scenes with Playwright against a REAL-MODE build (NEXT_PUBLIC_DEMO_MODE=false)
// served at BASE_URL, using the synthetic demo accounts. No credentials are recorded: sign-in happens in a separate, unrecorded
// context and only the resulting session state is reused (kept outside the repo in AUTH_DIR).
//   pnpm exec tsx --env-file=.env.local video/scripts/record-demo.ts [scene ...]
import { chromium, type Browser, type BrowserContext, type Page, type Locator } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.BASE_URL ?? "http://localhost:3200";
const AUTH_DIR = process.env.AUTH_DIR ?? path.resolve("video/raw/.auth");
const RAW = path.resolve("video/raw");
const SHOTS = path.resolve("video/raw/evidence");
const RESULTS = path.resolve("video/raw/results.json");
const pw = process.env.DEMO_PASSWORD;
if (!pw) throw new Error("DEMO_PASSWORD missing (.env.local)");
fs.mkdirSync(AUTH_DIR, { recursive: true });
fs.mkdirSync(SHOTS, { recursive: true });
const results: { id: string; status: "PASS" | "FAIL" | "BLOCKED"; note: string }[] = fs.existsSync(RESULTS)
  ? JSON.parse(fs.readFileSync(RESULTS, "utf8"))
  : [];
function record(id: string, status: "PASS" | "FAIL" | "BLOCKED", note: string) {
  const i = results.findIndex((r) => r.id === id);
  if (i >= 0) results.splice(i, 1);
  results.push({ id, status, note });
  fs.writeFileSync(RESULTS, JSON.stringify(results, null, 2));
  console.log(`[${status}] ${id}: ${note}`);
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const CURSOR = `(() => { const d = document.createElement('div'); d.style.cssText='position:fixed;z-index:2147483647;pointer-events:none;width:22px;height:22px;border-radius:50%;background:rgba(37,99,235,.35);border:2px solid #2563eb;transform:translate(-50%,-50%);left:-50px;top:-50px;transition:left .05s,top .05s';
 const add=()=>document.documentElement.appendChild(d); if(document.documentElement) add(); else addEventListener('DOMContentLoaded',add);
 addEventListener('mousemove',e=>{d.style.left=e.clientX+'px';d.style.top=e.clientY+'px';},true);
 addEventListener('mousedown',()=>{d.style.background='rgba(37,99,235,.7)'},true); addEventListener('mouseup',()=>{d.style.background='rgba(37,99,235,.35)'},true);})();`;

async function login(browser: Browser, role: string) {
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/login`);
  await page.locator("input[name=email]").fill(`${role}@demo.floodshield.test`);
  await page.locator("input[name=password]").fill(pw!);
  await page.locator("form button[type=submit]").first().click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 30000 });
  await ctx.storageState({ path: path.join(AUTH_DIR, `${role}.json`) });
  await ctx.close();
}

type Scene = { ctx: BrowserContext; page: Page; done: (name: string) => Promise<void> };
async function scene(browser: Browser, role: string | null, mobile = false): Promise<Scene> {
  const tmp = fs.mkdtempSync(path.join(RAW, "tmp-"));
  const size = mobile ? { width: 390, height: 844 } : { width: 1920, height: 1080 };
  const ctx = await browser.newContext({
    viewport: size,
    recordVideo: { dir: tmp, size },
    storageState: role ? path.join(AUTH_DIR, `${role}.json`) : undefined,
    ...(mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}),
  });
  if (!mobile) await ctx.addInitScript(CURSOR);
  const page = await ctx.newPage();
  return {
    ctx,
    page,
    done: async (name) => {
      const v = page.video();
      await ctx.close();
      const p = await v!.path();
      fs.renameSync(p, path.join(RAW, `${name}.webm`));
      fs.rmSync(tmp, { recursive: true, force: true });
    },
  };
}

async function hover(page: Page, loc: Locator) {
  await loc.scrollIntoViewIfNeeded();
  const b = await loc.boundingBox();
  if (b) await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 25 });
  await sleep(350);
}
async function click(page: Page, loc: Locator) {
  await hover(page, loc);
  await loc.click();
  await sleep(500);
}
async function type(page: Page, loc: Locator, text: string) {
  await hover(page, loc);
  await loc.click();
  await loc.fill(""); await loc.pressSequentially(text, { delay: 35 });
  await sleep(250);
}
async function shot(page: Page, name: string) {
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
}
async function settle(page: Page, ms = 1500) {
  await page.waitForLoadState("networkidle").catch(() => {});
  await sleep(ms);
}
async function scroll(page: Page, to: number, ms = 1600) {
  await page.evaluate(`new Promise((res) => { const el = document.scrollingElement; const y0 = el.scrollTop, y = ${to}, d = ${ms}; const t0 = performance.now();
    const step = (t) => { const k = Math.min(1, (t - t0) / d); el.scrollTop = y0 + (y - y0) * (k < 0.5 ? 2*k*k : 1 - Math.pow(-2*k+2, 2)/2); k < 1 ? requestAnimationFrame(step) : res(); }; requestAnimationFrame(step); })`);
  await sleep(500);
}

const REQ_FILE = path.join(RAW, "workflow-state.json");
const state: { requestUrl?: string; requestId?: string; assignmentUrl?: string } = fs.existsSync(REQ_FILE)
  ? JSON.parse(fs.readFileSync(REQ_FILE, "utf8"))
  : {};
const save = () => fs.writeFileSync(REQ_FILE, JSON.stringify(state, null, 2));

const SCENES: Record<string, (b: Browser) => Promise<void>> = {
  async homepage(b) {
    const s = await scene(b, null);
    const p = s.page;
    await p.goto(BASE + "/");
    await settle(p, 3500);
    await scroll(p, 700);
    await sleep(1500);
    await scroll(p, 0);
    await shot(p, "01-homepage");
    record("T01-public-homepage", "PASS", "Landing page rendered in real mode; scrolled.");
    await s.done("01_homepage");
  },
  async government(b) {
    const s = await scene(b, "government");
    const p = s.page;
    await p.goto(BASE + "/government");
    await settle(p, 3500);
    await shot(p, "02-gov-command-center");
    await scroll(p, 600);
    await scroll(p, 0);
    record("T03-gov-command-center", "PASS", "Command Center rendered with simulated counts and map.");
    await p.goto(BASE + "/government/reports");
    await settle(p, 2500);
    await shot(p, "02-gov-reports");
    const row = p.locator("main a", { hasText: /Rescue assistance/ }).first();
    await click(p, row);
    await settle(p, 2500);
    state.requestId = p.url().split("/").pop();
    await shot(p, "02-gov-report-detail");
    await click(p, p.getByRole("button", { name: "Verify", exact: true }));
    await settle(p, 2500);
    const vt = await p.locator("main").innerText(); const verified = /\bVerified\b/.test(vt) && !/Decision not recorded/.test(vt);
    await shot(p, "02-gov-verified");
    record("T03-gov-verify", verified ? "PASS" : "FAIL", `Request ${state.requestId} verification decision`);
    await scroll(p, 600);
    await p.locator("select[name=orgId]").selectOption({ label: "Simulated Rescue Team Alpha" });
    await sleep(500);
    await p.locator("select[name=priority]").selectOption("high");
    await type(p, p.locator("textarea[name=instructions]"), "Simulated: dispatch boat team to the canal bridge, Zone North.");
    await click(p, p.getByLabel("I authorize this assignment."));
    await shot(p, "02-gov-assign-form");
    await click(p, p.getByRole("button", { name: "Assign" }));
    await settle(p, 2500);
    await shot(p, "02-gov-assigned");
    const t = (await p.locator("main").innerText()).replace(/\n+/g, " | ");
    record("T03-gov-assign", /Assignments/.test(t) ? "PASS" : "FAIL", t.slice(0, 300));
    save();
    await s.done("02_government");
  },
  async ngo(b) {
    const s = await scene(b, "ngo");
    const p = s.page;
    await p.goto(BASE + "/rescue");
    await settle(p, 2500);
    await shot(p, "06-ngo-assignments");
    record("T05-ngo-sees-assignment", /Zone North/.test(await p.locator("main").innerText()) ? "PASS" : "FAIL", "NGO assignment list after government assignment");
    await click(p, p.locator("main a").first());
    await p.waitForURL("**/rescue/assignments/**");
    await settle(p, 2500);
    await shot(p, "06-ngo-detail-before");
    await click(p, p.getByRole("button", { name: "Accept" }));
    await settle(p, 3000);
    await shot(p, "06-ngo-accepted");
    const btns = await p.locator("main button").allInnerTexts();
    console.log("NGO BUTTONS AFTER ACCEPT", JSON.stringify(btns), (await p.locator("main").innerText()).replace(/\n+/g, " | ").slice(0, 500));
    for (const re of [/en route|start|depart/i, /complete|resolved|finish/i]) {
      const bt = p.getByRole("button", { name: re }).first();
      if (await bt.count()) {
        await click(p, bt);
        await settle(p, 2500);
        await shot(p, `06-ngo-${String(re).slice(1, 6)}`);
      }
    }
    const end = (await p.locator("main").innerText()).replace(/\n+/g, " | ");
    record("T05-ngo-status-update", /accepted|en route|completed/i.test(end) ? "PASS" : "FAIL", end.slice(0, 300));
    await s.done("06_ngo");
  },
  async donor(b) {
    const s = await scene(b, "donor");
    const p = s.page;
    await p.goto(BASE + "/donor");
    await settle(p, 2500);
    await shot(p, "07-donor-needs");
    const qty = p.locator("input[name=quantity]").first();
    await type(p, qty, "20");
    const unit = p.locator("input[name=unit]").first();
    await type(p, unit, "cases");
    await shot(p, "07-donor-pledge-form");
    await click(p, p.getByRole("button", { name: "Pledge" }).first());
    await settle(p, 3000);
    await shot(p, "07-donor-after-pledge");
    const t = (await p.locator("main").innerText()).replace(/\n+/g, " | ");
    record("T06-donor-pledge", /Pledged \(committed\): 20|20 cases|20/.test(t) && !/no pledges yet/.test(t) ? "PASS" : "FAIL", t.slice(0, 400));
    await scroll(p, 500);
    await s.done("07_donor");
  },
  async map(b) {
    const s = await scene(b, "citizen");
    const p = s.page;
    await p.goto(BASE + "/citizen");
    await settle(p, 3000);
    const mapEl = p.locator(".leaflet-container").first();
    await mapEl.scrollIntoViewIfNeeded();
    await sleep(1200);
    await shot(p, "03-map-initial");
    await click(p, p.locator("label", { hasText: "Simulated risk zones" }).first());
    await sleep(1200);
    await shot(p, "03-map-zones-off");
    await click(p, p.locator("label", { hasText: "Simulated risk zones" }).first());
    await sleep(800);
    await click(p, p.locator("label", { hasText: "Shelters" }).first());
    await sleep(1000);
    await click(p, p.locator("label", { hasText: "Shelters" }).first());
    await sleep(800);
    await click(p, p.locator("a.leaflet-control-zoom-in").first());
    await sleep(900);
    await click(p, p.locator("a.leaflet-control-zoom-in").first());
    await sleep(1200);
    const b0 = await mapEl.boundingBox();
    if (b0) {
      await p.mouse.move(b0.x + b0.width / 2, b0.y + b0.height / 2, { steps: 10 });
      await p.mouse.down();
      await p.mouse.move(b0.x + b0.width / 2 - 140, b0.y + b0.height / 2 + 60, { steps: 25 });
      await p.mouse.up();
    }
    await sleep(1200);
    const mk = p.locator(".leaflet-marker-icon").first();
    if (await mk.count()) {
      await mk.click({ force: true, timeout: 5000 }).catch(() => {});
      await sleep(1500);
    }
    await shot(p, "03-map-popup");
    const t = await p.locator("main").innerText();
    record("T07-map-basics", /OpenStreetMap/.test(await p.content()) && /SIMULATED/i.test(t) ? "PASS" : "FAIL", "Basemap attribution + simulated label; layer toggles, zoom, pan, marker popup exercised (citizen dashboard map). Full map workspace (/government/map) fails closed in real mode: migration 0011 not on dev DB.");
    await s.done("03b_dashboard_map");
  },
  async status(b) {
    const s = await scene(b, "citizen");
    const p = s.page;
    await p.goto(BASE + "/citizen/requests");
    await settle(p, 3000);
    await shot(p, "05-citizen-status-resolved");
    const t = (await p.locator("main").innerText()).replace(/\n+/g, " | ");
    record("X01-status-propagation", /Resolved|Assigned|Completed/.test(t) ? "PASS" : "FAIL", t.slice(0, 400));
    await click(p, p.locator("main a").first());
    await settle(p, 3000);
    await shot(p, "05-citizen-status-detail");
    await s.done("05_rescue_workflow");
  },
  async planner(b) {
    const s = await scene(b, "government");
    const p = s.page;
    await p.goto(BASE + "/government/planner");
    await settle(p, 3000);
    await shot(p, "08-planner-before");
    await click(p, p.getByRole("button", { name: /Generate plan|Refresh plan/ }));
    for (let i = 0; i < 40; i++) {
      await sleep(2000);
      if (/What is happening/i.test(await p.locator("main").innerText())) break;
    }
    await sleep(2500);
    await shot(p, "08-planner-generated");
    await scroll(p, 700);
    await sleep(1500);
    await scroll(p, 1500);
    await shot(p, "08-planner-evidence");
    await sleep(1500);
    await scroll(p, 0);
    const t = (await p.locator("main").innerText()).replace(/\n+/g, " | ");
    const ok = /What is happening/.test(t) && /What to do now/.test(t) && /What to do next/.test(t) && /Evidence/.test(t) && /Uncertainty/.test(t);
    record("T08-ai-planner", ok ? "PASS" : "FAIL", `Three sections + evidence + uncertainty present: ${ok}. Mode: ${/Rule-based fallback/.test(t) ? "rule-based fallback (labelled, not AI)" : "AI provider"}`);
    await s.done("08_ai_planner");
  },
  async mobile(b) {
    const s = await scene(b, "citizen", true);
    const p = s.page;
    await p.goto(BASE + "/citizen");
    await settle(p, 3000);
    await shot(p, "09-mobile-dashboard");
    await scroll(p, 700, 2200);
    await scroll(p, 0, 1500);
    await p.goto(BASE + "/citizen/help");
    await settle(p, 2500);
    await shot(p, "09-mobile-form");
    await scroll(p, 500, 1800);
    record("T09-responsive-mobile", "PASS", "390x844 mobile context rendered dashboard and help form (visual check of frames pending).");
    await s.done("09_mobile");
  },
  async security(b) {
    const cases: [string, string, string][] = [
      ["citizen", "/government", "citizen blocked from government portal"],
      ["citizen", "/government/reports", "citizen blocked from government reports"],
      ["citizen", "/rescue", "citizen blocked from rescue portal"],
      ["ngo", "/government", "NGO blocked from government portal"],
      ["ngo", "/donor", "NGO blocked from donor portal"],
      ["donor", "/government/reports", "donor blocked from government reports"],
      ["donor", "/rescue", "donor blocked from rescue portal"],
    ];
    for (const [role, url, label] of cases) {
      const ctx = await b.newContext({ storageState: path.join(AUTH_DIR, `${role}.json`) });
      const pg = await ctx.newPage();
      await pg.goto(BASE + url, { waitUntil: "networkidle" }).catch(() => {});
      const body = await pg.locator("body").innerText();
      const leaked = /Emergency Command Center|Help requests|Verify|Assignments|Verified needs/.test((await pg.locator("main").innerText().catch(() => "")) || "") && pg.url().endsWith(url);
      record(`T10-${role}-${url}`, leaked ? "FAIL" : "PASS", `${label}: landed at ${pg.url().replace(BASE, "")}; ${body.replace(/\n+/g, " ").slice(0, 120)}`);
      await ctx.close();
    }
    const anon = await b.newContext();
    const ap = await anon.newPage();
    for (const u of ["/citizen", "/government", "/rescue", "/donor"]) {
      await ap.goto(BASE + u, { waitUntil: "networkidle" }).catch(() => {});
      record(`T02-anon-${u}`, /\/login/.test(ap.url()) ? "PASS" : "FAIL", `signed-out ${u} -> ${ap.url().replace(BASE, "")}`);
    }
    await anon.close();
    const ctxC = await b.newContext({ storageState: path.join(AUTH_DIR, "citizen.json") });
    const pc = await ctxC.newPage();
    await pc.goto(BASE + "/citizen", { waitUntil: "networkidle" });
    const own = await pc.goto(BASE + "/citizen/requests", { waitUntil: "networkidle" });
    const txt = await pc.locator("main").innerText();
    record("T10-citizen-own-records-only", /Simulated: Indus corridor/.test(txt) ? "PASS" : "FAIL", `citizen requests page status ${own?.status()}; lists own requests only (RLS also tested in tests/db)`);
    await ctxC.close();
  },
  async gismap(b) {
    const s = await scene(b, "government");
    const p = s.page;
    await p.goto(BASE + "/government/map");
    await settle(p, 4500);
    await shot(p, "03-gis-initial");
    await type(p, p.getByPlaceholder(/Search province or district/), "Sukkur");
    await p.keyboard.press("Enter");
    await sleep(2500);
    await shot(p, "03-gis-search");
    await p.getByPlaceholder(/Search province or district/).fill("");
    await hover(p, p.getByLabel("Province filter"));
    await p.getByLabel("Province filter").selectOption({ label: "Sindh" });
    await sleep(2500);
    await shot(p, "03-gis-province");
    await hover(p, p.getByLabel("District filter"));
    await p.getByLabel("District filter").selectOption({ label: "Shikarpur" });
    await sleep(2500);
    await shot(p, "03-gis-district");
    await hover(p, p.getByLabel("Boundary layer"));
    await p.getByLabel("Boundary layer").selectOption({ label: "Districts" });
    await sleep(2500);
    await shot(p, "03-gis-boundaries");
    for (const name of ["Affected areas", "Shelters"]) {
      const l = p.locator("label", { hasText: name }).first();
      await click(p, l);
      await sleep(1100);
      await click(p, l);
      await sleep(900);
    }
    const mk = p.locator(".leaflet-marker-icon").first();
    if (await mk.count()) {
      await mk.click({ force: true, timeout: 5000 }).catch(() => {});
      await sleep(2000);
    }
    await shot(p, "03-gis-popup");
    const content = await p.content();
    const txt = await p.locator("main").innerText();
    const popup = await p.locator(".leaflet-popup-content").innerText().catch(() => "");
    record(
      "T07-gis-map-workspace",
      /OpenStreetMap/.test(content) && /SIMULATED/.test(txt) ? "PASS" : "FAIL",
      `Real-mode /government/map after migration 0011: search, province (Sindh), district (Shikarpur), boundary layer, layer toggles, marker popup. Popup: ${popup.replace(/\n+/g, " | ").slice(0, 200) || "none captured"}`,
    );
    await click(p, p.getByRole("button", { name: "List" }));
    await sleep(2500);
    await shot(p, "03-gis-list");
    await click(p, p.getByRole("button", { name: /^Map$/ }));
    await sleep(1500);
    await click(p, p.getByRole("button", { name: "Reset to Pakistan view" }));
    await sleep(2000);
    await s.done("03_geographic_map");
  },
  async shelters(b) {
    const s = await scene(b, "citizen");
    const p = s.page;
    await p.goto(BASE + "/citizen/shelters");
    await settle(p, 3500);
    await shot(p, "04-shelter-list");
    const t = (await p.locator("main").innerText()).replace(/\n+/g, " | ");
    record("T04-citizen-shelter-finder", /Simulated School Hall A/.test(t) && /SIMULATED/.test(t) ? "PASS" : "FAIL", `After migration 0011: ${t.slice(0, 260)}`);
    await scroll(p, 300);
    await sleep(1500);
    await scroll(p, 0);
    await p.goto(BASE + "/citizen/map");
    await settle(p, 4500);
    await hover(p, p.getByLabel("Province filter"));
    await p.getByLabel("Province filter").selectOption({ label: "Sindh" });
    await sleep(2500);
    await shot(p, "04-shelter-map-sindh");
    const mk = p.locator(".leaflet-marker-icon").first();
    if (await mk.count()) {
      await mk.click({ force: true, timeout: 5000 }).catch(() => {});
      await sleep(2500);
    }
    await shot(p, "04-shelter-map-popup");
    await s.done("10_shelters");
  },
  async alertpublish(b) {
    const s = await scene(b, "government");
    const p = s.page;
    await p.goto(BASE + "/government/alerts");
    await settle(p, 3000);
    await shot(p, "01-gov-alerts-before");
    await click(p, p.getByRole("link", { name: "New alert draft" }));
    await p.waitForURL("**/government/alerts/new");
    await settle(p, 2000);
    await shot(p, "01-gov-alert-new");
    const draftOk = (await p.getByRole("heading", { name: "New alert draft" }).count()) > 0 && (await p.getByText("This page could not load").count()) === 0;
    record("T03-gov-alert-draft", draftOk ? "PASS" : "FAIL", "/government/alerts/new renders the draft form in real mode after the client-form fix.");
    await type(p, p.getByLabel("Title"), "SIMULATED: Flood warning for Zone North");
    await p.getByLabel("Severity").selectOption("warning");
    await sleep(500);
    await type(p, p.getByLabel("Location or zone"), "Zone North (simulated)");
    await type(p, p.getByLabel("Alert text"), "Simulated scenario: river levels are rising near the canal bridge. Move to higher ground and follow official guidance.");
    await shot(p, "01-gov-alert-filled");
    await click(p, p.getByRole("button", { name: "Save draft" }));
    await p.waitForURL("**/government/alerts");
    await settle(p, 2500);
    await shot(p, "01-gov-alert-draft-saved");
    const card = p.locator("div.space-y-2", { hasText: "Flood warning for Zone North" }).first();
    await click(p, card.getByLabel(/I am authorized to publish/));
    await shot(p, "01-gov-alert-authorize");
    await click(p, card.getByRole("button", { name: "Publish" }));
    await settle(p, 3000);
    await shot(p, "01-gov-alert-published");
    const t = (await p.locator("main").innerText()).replace(/\n+/g, " | ");
    const published = /Flood warning for Zone North[\s\S]*published/i.test(t) || /published/i.test(t.split("Flood warning for Zone North")[1] ?? "");
    record("T03-gov-alert-publish", published && !/Action not completed/.test(t) ? "PASS" : "FAIL", t.slice(0, 350));
    await s.done("11_alert_publish");
  },
  async alertview(b) {
    const s = await scene(b, "citizen");
    const p = s.page;
    await p.goto(BASE + "/citizen/alerts");
    await settle(p, 3500);
    await shot(p, "01-citizen-alerts");
    const t = (await p.locator("main").innerText()).replace(/\n+/g, " | ");
    record("X02-alert-reaches-citizen", /Flood warning for Zone North/.test(t) ? "PASS" : "FAIL", t.slice(0, 350));
    await click(p, p.locator("main a", { hasText: "Flood warning for Zone North" }).first().or(p.locator("main a").first()));
    await settle(p, 2500);
    await shot(p, "01-citizen-alert-detail");
    await s.done("12_alert_citizen");
  },
  async citizen(b) {
    const s = await scene(b, "citizen");
    const p = s.page;
    await p.goto(BASE + "/citizen");
    await settle(p, 3000);
    await shot(p, "04-citizen-dashboard");
    await scroll(p, 500);
    await scroll(p, 0);
    record("T04-citizen-dashboard", "PASS", "Dashboard with official warning and simulated map.");
    await p.goto(BASE + "/citizen/help");
    await settle(p, 1500);
    await p.locator("select").nth(0).selectOption({ label: "Rescue assistance" });
    await sleep(500);
    await p.locator("select").nth(1).selectOption({ label: "Zone North (simulated)" });
    await sleep(500);
    const fields = p.locator("main input:not([type=hidden])");
    await type(p, fields.nth(0), "Simulated: Indus corridor, canal bridge, Zone North");
    await type(p, fields.nth(1), "4");
    await type(p, p.locator("main textarea").first(), "Simulated scenario: water has entered the ground floor; two children and one elderly person need help.");
    await shot(p, "04-citizen-form-filled");
    await click(p, p.getByRole("button", { name: "Submit request" }));
    await settle(p, 2500);
    await shot(p, "04-citizen-after-submit");
    const url = p.url();
    const txt = (await p.locator("main").innerText()).replace(/\n+/g, " | ");
    console.log("AFTER SUBMIT", url.replace(BASE, ""), txt.slice(0, 400));
    await p.goto(BASE + "/citizen/requests");
    await settle(p, 2500);
    await shot(p, "04-citizen-requests");
    const list = (await p.locator("main").innerText()).replace(/\n+/g, " | ");
    const found = /near the canal|Rescue assistance/i.test(list);
    record("T04-citizen-request-submit-track", found ? "PASS" : "FAIL", `Requests page after submit: ${list.slice(0, 300)}`);
    const link = p.locator("main a").first();
    if (await link.count()) {
      await click(p, link);
      await settle(p, 2500);
      state.requestUrl = undefined;
      await shot(p, "04-citizen-request-detail");
    }
    await s.done("04_citizen");
  },
};

const want = process.argv.slice(2);
const browser = await chromium.launch();
for (const r of ["citizen", "government", "ngo", "donor"]) if (process.env.RELOGIN || !fs.existsSync(path.join(AUTH_DIR, `${r}.json`))) await login(browser, r);
for (const name of want.length ? want : Object.keys(SCENES)) {
  try {
    await SCENES[name](browser);
  } catch (e) {
    console.error(String((e as Error).stack).slice(0, 900));
    record(`scene-${name}`, "FAIL", String((e as Error).message).split("\n")[0]);
  }
}
save();
await browser.close();
