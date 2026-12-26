import { defineConfig, devices } from "@playwright/test";

/**
 * The UI audit: opens every screen and every shared component, on desktop and phone, in light and dark, and saves a
 * screenshot and measurements of each. `npm run ui:audit` (needs the running stack: `scripts/e2e-stack.sh up`), then
 * `npm run ui:score`. See docs/ui-quality.md.
 */
const desktop = { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } };
const phone = devices["Pixel 7"];

export default defineConfig({
  testDir: ".",
  testMatch: /.*\.audit\.ts/,
  outputDir: "../../test-results/ui-audit",
  globalSetup: "./fixtures.ts",
  fullyParallel: true,
  workers: process.env.UI_AUDIT_WORKERS ? Number(process.env.UI_AUDIT_WORKERS) : 3,
  timeout: 60_000,
  // Many failures mean a broken stack, not broken screens.
  maxFailures: 12,
  reporter: [["line"]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3002",
    trace: "off",
    actionTimeout: 10_000,
    // A machine whose Chromium isn't the one Playwright downloads.
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  projects: [
    { name: "desktop-light", use: { ...desktop, colorScheme: "light" } },
    { name: "phone-light", use: { ...phone, colorScheme: "light" } },
    { name: "desktop-dark", use: { ...desktop, colorScheme: "dark" } },
    { name: "phone-dark", use: { ...phone, colorScheme: "dark" } },
  ],
});
