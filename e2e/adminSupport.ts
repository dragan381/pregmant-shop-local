import { expect, type Locator, type Page } from "@playwright/test";
import { E2E_PASSWORD } from "./users";

// Shared by the admin specs (admin.spec.ts, headers.spec.ts).

/** The admin's first compile under `npm run dev` is slow. */
export const ADMIN_NAV = { timeout: 60_000 };

/** The "Odjava" button in the page header, found by its accessible name. */
export const headerLogout = (target: Page): Locator => target.getByRole("banner").getByRole("link", { name: "Odjava" });

/**
 * Logs in through the admin form. Retried as a whole: under the dev server with three browsers,
 * WebKit occasionally fails the login post itself ("Load failed"). An attempt that did log in is
 * detected and not repeated.
 */
export async function loginToAdmin(target: Page, email: string): Promise<void> {
  await expect(async () => {
    await target.goto("/admin/login", ADMIN_NAV);
    if (/\/admin\/?$/.test(new URL(target.url()).pathname)) return; // already logged in
    const submit = target.getByRole("button", { name: "Prijava" });
    await waitForHydration(submit);
    await target.locator("#field-email").fill(email);
    await target.locator("#field-password").fill(E2E_PASSWORD);
    await submit.click();
    await target.waitForURL(/\/admin\/?$/, { timeout: 30_000 });
  }).toPass({ timeout: 100_000 });
  await expect(headerLogout(target)).toBeVisible(ADMIN_NAV);
}

/**
 * Resolves once React (19.3) has hydrated the element: React attaches a `__reactProps$…` object to
 * each DOM node it owns. An internal detail, so recheck it when React is upgraded.
 */
export async function waitForHydration(locator: Locator): Promise<void> {
  await expect
    .poll(() => locator.evaluate((element) => Object.keys(element).some((key) => key.startsWith("__reactProps"))), ADMIN_NAV)
    .toBe(true);
}
