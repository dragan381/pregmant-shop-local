import { defineConfig, devices } from "@playwright/test";

/**
 * US-019 against a closed environment (FR-105, FR-142 to FR-144; Phase 7b): `npm run start` of an
 * existing build (run `npm run build` first) with `APP_ENV=preview`. The switch is set to `off` on
 * purpose: a preview must stay closed whatever it says. HTTP requests only, so one browser project.
 *
 * The values below are fake test values, never used on a real environment. A preview needs an
 * https SITE_URL, S3 settings and 32-character secrets (lib/env.ts); the pages under test touch
 * neither S3 nor email. DATABASE_URI comes from the environment (CI) or `.env.local`.
 */
const port = Number(process.env.PRELAUNCH_E2E_PORT ?? 3100);
const baseURL = `http://localhost:${port}`;

export const PRELAUNCH_E2E_USER = "e2e";
export const PRELAUNCH_E2E_PASSWORD = "e2e-prelaunch-pass-0001"; // gitleaks:allow (test-only value)

export default defineConfig({
  testDir: "./e2e",
  testMatch: "prelaunch.spec.ts",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: { baseURL },
  projects: [{ name: "prelaunch", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npm run start -- --port ${port}`,
    url: `${baseURL}/health`,
    // Never reuse a server already on the port: it might be an open (unprotected) one.
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      APP_ENV: "preview",
      PRELAUNCH_PROTECTION: "off",
      PRELAUNCH_USER: PRELAUNCH_E2E_USER,
      PRELAUNCH_PASSWORD: PRELAUNCH_E2E_PASSWORD,
      SITE_URL: "https://prelaunch-e2e.example.test",
      PAYLOAD_SECRET: "e2e-prelaunch-payload-secret-not-real", // gitleaks:allow (test-only value)
      IP_HASH_SECRET: "e2e-prelaunch-ip-hash-secret-not-real", // gitleaks:allow (test-only value)
      TRUSTED_IP_HEADER: "x-forwarded-for",
      S3_BUCKET: "prelaunch-e2e",
      S3_ENDPOINT: "https://s3.prelaunch-e2e.example.test",
      S3_REGION: "auto",
      S3_ACCESS_KEY_ID: "e2e-fake-key-id",
      S3_SECRET_ACCESS_KEY: "e2e-fake-secret-key", // gitleaks:allow (test-only value)
      // `next start` also reads .env.local; blank what would make the run differ from CI.
      HSTS_ENABLED: "",
      CSP_MODE: "",
      SMTP_HOST: "",
      SMTP_PORT: "",
      SMTP_USER: "",
      SMTP_PASS: "",
      EMAIL_FROM: "",
      TEST_ORDERS_TOKEN: "",
    },
  },
});
