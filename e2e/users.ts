/**
 * Test accounts that `e2e/global-setup.ts` creates in the local or CI database before the specs run
 * (plan §5). Test-only credentials: the setup refuses to run on preview or production.
 */
export const E2E_PASSWORD = "e2e-test-lozinka-pregmat"; // gitleaks:allow (local and CI test accounts only)

/** The Playwright projects (playwright.config.ts). */
export const E2E_BROWSERS = ["chromium", "firefox", "webkit"] as const;

/**
 * One Editor per browser: Payload keeps the login sessions on the user record, so two browsers
 * logging in to the same account at once can drop each other's session.
 */
export function editorFor(browser: string): { email: string; role: "editor" } {
  return { email: `e2e-urednik-${browser}@test.pregmat.local`, role: "editor" };
}

/**
 * One Administrator per browser for `admin-totp.spec.ts` (Phase 7.4): each code is accepted once per
 * account, and parallel logins to one account would race on Payload's session list.
 */
export function adminFor(browser: string): { email: string; role: "admin" } {
  return { email: `e2e-admin-${browser}@test.pregmat.local`, role: "admin" };
}

/**
 * The known second-factor secret of every E2E Administrator (NFR-055; the setup stores it encrypted).
 * Test-only, like the password: the setup refuses to run on preview or production.
 */
export const E2E_TOTP_SECRET = "KVKFKRCPNZQUYMLXOVYDSQKJKZDTSRLD"; // gitleaks:allow (local and CI test accounts only)

/** One more Editor per browser for `headers.spec.ts`, which runs next to `admin.spec.ts` (Phase 7.3). */
export function cspEditorFor(browser: string): { email: string; role: "editor" } {
  return { email: `e2e-csp-${browser}@test.pregmat.local`, role: "editor" };
}

export const E2E_USERS = {
  admin: { email: "e2e-admin@test.pregmat.local", role: "admin" },
  // Not used by a spec since Phase 7.2 (one Editor per browser); kept for manual checks.
  editor: { email: "e2e-urednik@test.pregmat.local", role: "editor" },
} as const;

/** Every account the global setup creates; the Administrator first (F14). */
export const E2E_ACCOUNTS: readonly { email: string; role: "admin" | "editor" }[] = [
  E2E_USERS.admin,
  E2E_USERS.editor,
  ...E2E_BROWSERS.map(adminFor),
  ...E2E_BROWSERS.map(editorFor),
  ...E2E_BROWSERS.map(cspEditorFor),
];

export const TEST_PAGE_PREFIX = "e2e-stranica-";

/** The info page each browser edits in `admin.spec.ts` (FR-141); created by the global setup. */
export function testPageFor(browser: string) {
  const text = "[E2E] Test stranica za proveru administracije.";
  return {
    slug: `${TEST_PAGE_PREFIX}${browser}`,
    title: `[E2E] Stranica ${browser}`,
    body: {
      root: {
        type: "root",
        direction: "ltr" as const,
        format: "" as const,
        indent: 0,
        version: 1,
        children: [
          {
            type: "paragraph",
            direction: "ltr" as const,
            format: "" as const,
            indent: 0,
            version: 1,
            textFormat: 0,
            children: [{ type: "text", text, detail: 0, format: 0, mode: "normal", style: "", version: 1 }],
          },
        ],
      },
    },
  };
}
