/**
 * Test accounts that `e2e/global-setup.ts` creates in the local or CI database before the specs run
 * (plan §5). Test-only credentials: the setup refuses to run on preview or production.
 */
export const E2E_PASSWORD = "e2e-test-lozinka-pregmat"; // gitleaks:allow (local and CI test accounts only)

export const E2E_USERS = {
  admin: { email: "e2e-admin@test.pregmat.local", role: "admin" },
  editor: { email: "e2e-urednik@test.pregmat.local", role: "editor" },
} as const;
