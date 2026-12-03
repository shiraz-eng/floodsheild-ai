import { defineConfig } from "@playwright/test";

// Browser tests. Build with NEXT_PUBLIC_DEMO_MODE=true and serve with `next start` (see docs/DEVELOPMENT_SETUP.md), then set
// E2E_BASE_URL. Without E2E_BASE_URL the config starts `pnpm dev` (set NEXT_PUBLIC_DEMO_MODE=true in the environment or .env.local).
// The 10 s assertion timeout absorbs first-request latency on a freshly started server (one cold-start flake was observed at 5 s).
export default defineConfig({
  testDir: "tests/e2e",
  expect: { timeout: 10_000 },
  use: { baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000" },
  projects: [
    { name: "desktop", use: { viewport: { width: 1280, height: 800 } } },
    { name: "mobile", use: { viewport: { width: 360, height: 740 } } },
  ],
  webServer: process.env.E2E_BASE_URL ? undefined : { command: "pnpm dev", url: "http://localhost:3000", reuseExistingServer: true },
});
