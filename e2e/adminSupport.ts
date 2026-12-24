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
  await submitAdminLogin(target, email, /\/admin\/?$/);
  await expect(headerLogout(target)).toBeVisible(ADMIN_NAV);
}

/**
 * The password step only, waiting for the page it lands on: the dashboard for an Editor,
 * "Potvrda prijave" (`/admin/potvrda`) for an Administrator, who still owes the code (NFR-055).
 */
export async function submitAdminLogin(target: Page, email: string, landing: RegExp): Promise<void> {
  await expect(async () => {
    await target.goto("/admin/login", ADMIN_NAV);
    if (landing.test(new URL(target.url()).pathname)) return; // already logged in
    const submit = target.getByRole("button", { name: "Prijava" });
    await waitForHydration(submit);
    await target.locator("#field-email").fill(email);
    await target.locator("#field-password").fill(E2E_PASSWORD);
    await submit.click();
    await target.waitForURL((url) => landing.test(url.pathname), { timeout: 30_000 });
  }).toPass({ timeout: 100_000 });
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

/**
 * Collects CSP violations of every document the page loads, from before any page script runs.
 * Each event goes to Node at once (`exposeFunction`), so a full navigation loses none (review
 * MINOR 6); the console text is a second signal for browsers that log without firing the event.
 */
export async function watchViolations(page: Page): Promise<() => Promise<string[]>> {
  const found: string[] = [];
  page.on("console", (message) => {
    if (/Content[- ]Security[- ]Policy/i.test(message.text())) found.push(message.text());
  });
  await page.exposeFunction("__reportCspViolation", (text: string) => {
    found.push(text);
  });
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      const report = (window as unknown as { __reportCspViolation: (text: string) => void }).__reportCspViolation;
      report(`${event.violatedDirective} ${event.blockedURI}`);
    });
  });
  // Let reports from the last page arrive before they are read.
  return async () => {
    await page.waitForTimeout(250);
    return [...found];
  };
}
