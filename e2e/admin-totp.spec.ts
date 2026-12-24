import { expect, test } from "@playwright/test";
import { totpCode } from "../lib/security/totp";
import { ADMIN_NAV, headerLogout, submitAdminLogin, waitForHydration, watchViolations } from "./adminSupport";
import { DESKTOP_VIEWPORT, PHONE_VIEWPORT } from "./support";
import { adminFor, E2E_TOTP_SECRET } from "./users";

/**
 * The Administrator's second factor in the browser (NFR-055, Phase 7.4): password, then
 * "Potvrda prijave" with the code from the authenticator app. One Administrator per browser
 * (`adminFor`), set up by `e2e/global-setup.ts` with the known test secret. The Editor's login
 * without a code is covered by `admin.spec.ts`. Codes come from `lib/security/totp.ts`, whose RFC
 * test vectors are in its unit test (plan deviation: not `otplib`).
 */

test.describe.configure({ mode: "serial", timeout: 180_000 });

const POTVRDA = /\/admin\/potvrda\/?$/;

test("an Administrator must enter the code before the admin opens", async ({ browser, browserName }, testInfo) => {
  test.setTimeout(300_000);
  const context = await browser.newContext({ viewport: DESKTOP_VIEWPORT });
  const page = await context.newPage();
  const violations = await watchViolations(page);
  const email = adminFor(browserName).email;

  await submitAdminLogin(page, email, POTVRDA);
  await expect(page.getByRole("heading", { level: 1, name: "Potvrda prijave" })).toBeVisible(ADMIN_NAV);
  await expect(page.getByRole("complementary").getByRole("navigation")).toHaveCount(0);

  // Any admin address leads back here while the code is owed, keeping the page asked for.
  await page.goto("/admin/collections/users", ADMIN_NAV);
  await expect(page).toHaveURL(/\/admin\/potvrda\?redirect=(%2F|\/)admin(%2F|\/)collections(%2F|\/)users$/);

  const field = page.getByLabel("Kod iz aplikacije");
  const submit = page.getByRole("button", { name: "Potvrdi" });
  await waitForHydration(submit);
  await field.fill(wrongCode());
  await submit.click();
  // Next's route announcer is also role="alert", so match the form's message by its text.
  await expect(page.getByRole("alert").filter({ hasText: "Kod nije tačan" })).toBeVisible();
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await expect(page).toHaveURL(/\/admin\/potvrda/);

  // Each step is accepted once: a CI retry within the same 30 s uses the next step, which the
  // check also accepts (review MINOR 6).
  await field.fill(totpCode(E2E_TOTP_SECRET, Date.now() + testInfo.retry * 30_000));
  await submit.click();
  await page.waitForURL((url) => url.pathname === "/admin/collections/users", ADMIN_NAV);
  await expect(headerLogout(page)).toBeVisible(ADMIN_NAV);
  await expect(page.getByRole("heading", { level: 1, name: "Korisnici" })).toBeVisible(ADMIN_NAV);
  expect(await violations()).toEqual([]);

  // Logging out ends the confirmation: the next login asks for a code again.
  await headerLogout(page).click();
  await page.waitForURL(/\/admin\/login/, ADMIN_NAV);
  await submitAdminLogin(page, email, POTVRDA);
  await expect(page.getByRole("heading", { level: 1, name: "Potvrda prijave" })).toBeVisible(ADMIN_NAV);
  await context.close();
});

test("the code page fits a phone and its controls are at least 44 px", async ({ browser, browserName }) => {
  const context = await browser.newContext({ viewport: PHONE_VIEWPORT });
  const page = await context.newPage();
  await submitAdminLogin(page, adminFor(browserName).email, POTVRDA);
  for (const control of [page.getByLabel("Kod iz aplikacije"), page.getByRole("button", { name: "Potvrdi" }), page.getByRole("link", { name: "Odjava" })]) {
    await expect(control).toBeVisible(ADMIN_NAV);
    const box = await control.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(PHONE_VIEWPORT.width);
  }
  await expect(page.getByLabel("Kod iz aplikacije")).toHaveAttribute("autocomplete", "one-time-code");
  await expect(page.getByLabel("Kod iz aplikacije")).toHaveAttribute("inputmode", "numeric");
  await context.close();
});

/** A six-digit code that none of the accepted steps (previous, current, next) produces right now. */
function wrongCode(): string {
  const now = Date.now();
  const valid = new Set([-1, 0, 1, 2].map((offset) => totpCode(E2E_TOTP_SECRET, now + offset * 30_000)));
  for (let candidate = 0; ; candidate += 1) {
    const code = String(candidate).padStart(6, "0");
    if (!valid.has(code)) return code;
  }
}
