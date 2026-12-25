import { defineConfig, devices } from "@playwright/test";

const isCi = Boolean(process.env.CI);
// Another port when 3000 is busy, for example with a dev server still running: E2E_PORT=3100.
const port = Number(process.env.E2E_PORT ?? 3000);
const baseURL = `http://localhost:${port}`;

/**
 * E2E on Chromium, Firefox and WebKit (NFR-019). Locally the specs run against `npm run dev` (an
 * already running dev server is reused); in CI the job has built the app, so only `npm run start`.
 */
export default defineConfig({
  testDir: "./e2e",
  // Needs a closed (preview) server of its own: `npm run test:e2e:prelaunch` (Phase 7b).
  testIgnore: "prelaunch.spec.ts",
  // Admin test accounts and pages in the app's database (Phases 7.1, 7.2; plan §5).
  globalSetup: "./e2e/global-setup.ts",
  // Removes the per-browser test pages again (Phase 7.2).
  globalTeardown: "./e2e/global-teardown.ts",
  fullyParallel: true,
  forbidOnly: isCi,
  retries: isCi ? 1 : 0,
  workers: isCi ? 2 : undefined,
  reporter: isCi ? [["github"], ["list"]] : "list",
  use: {
    baseURL,
    // CI keeps the trace of every failed attempt, so a one-off failure (such as a Firefox admin
    // stall) can be diagnosed even when the retry passes or fails differently.
    trace: isCi ? "retain-on-failure" : "on-first-retry",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
  webServer: {
    command: isCi ? `npm run start -- --port ${port}` : `npm run dev -- --port ${port}`,
    url: baseURL,
    reuseExistingServer: !isCi,
    // Payload accepts the admin session cookie only from SITE_URL (csrf), so it follows the port.
    env: { SITE_URL: baseURL },
    timeout: 180_000,
  },
});
