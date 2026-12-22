import { withLocalPayload, type LocalPayload } from "./localPayload";
import { E2E_ACCOUNTS, E2E_BROWSERS, E2E_PASSWORD, testPageFor } from "./users";

/**
 * Creates (or resets) the Administrator and Editor test accounts and the per-browser test pages
 * through the Payload Local API (plan §5, Phase 7.1 and 7.2). Idempotent. The Administrator goes
 * first, because the first account of an empty database always becomes one (F14). The admin specs
 * fail with a login error when the database was unavailable.
 */
export default async function globalSetup(): Promise<void> {
  await withLocalPayload("to create the E2E test accounts and pages", async (payload) => {
    await upsertTestAccounts(payload);
    await upsertTestPages(payload);
  });
}

/** Creates each test account, or resets its password, role and lockout when it exists. */
async function upsertTestAccounts(payload: LocalPayload): Promise<void> {
  for (const { email, role } of E2E_ACCOUNTS) {
    const { docs } = await payload.find({ collection: "users", where: { email: { equals: email } }, limit: 1 });
    const existing = docs[0];
    if (existing) {
      await payload.update({
        collection: "users",
        id: existing.id,
        data: { password: E2E_PASSWORD, role, loginAttempts: 0, lockUntil: null },
      });
    } else {
      await payload.create({ collection: "users", data: { email, password: E2E_PASSWORD, role } });
    }
  }
}

/**
 * One page per browser for the FR-141 admin checks, created the way the seed creates pages
 * (`overrideAccess`; nobody can create one through the admin). The six real pages arrive with the
 * Phase 8 seed and are left alone here. Removed again by the global teardown.
 */
async function upsertTestPages(payload: LocalPayload): Promise<void> {
  for (const browser of E2E_BROWSERS) {
    const { slug, title, body } = testPageFor(browser);
    const { docs } = await payload.find({ collection: "pages", where: { slug: { equals: slug } }, limit: 1 });
    const existing = docs[0];
    if (existing) {
      await payload.update({ collection: "pages", id: existing.id, data: { title, body }, overrideAccess: true });
    } else {
      await payload.create({ collection: "pages", data: { slug, title, body }, overrideAccess: true });
    }
  }
}
