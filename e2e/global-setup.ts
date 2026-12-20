import { existsSync } from "node:fs";
import { assertLocalDatabase } from "../tests/localDatabase";
import { E2E_PASSWORD, E2E_USERS } from "./users";

/**
 * Creates (or resets) the Administrator and Editor test accounts through the Payload Local API,
 * in the same database the app under test uses (plan §5, Phase 7.1). Idempotent. The Administrator
 * goes first, because the first account of an empty database always becomes one (F14).
 *
 * In CI a database is required. Locally a missing or unreachable database only skips the accounts
 * with a warning, so the storefront specs (which read no database before Phase 9) still run; the
 * admin specs then fail with a login error.
 */
export default async function globalSetup(): Promise<void> {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  const appEnv = process.env.APP_ENV;
  if (appEnv === "preview" || appEnv === "production") {
    throw new Error(`E2E test accounts must never be created on APP_ENV=${appEnv}.`);
  }
  if (!process.env.DATABASE_URI) {
    if (process.env.CI) throw new Error("DATABASE_URI is required for the E2E test accounts in CI.");
    console.warn("[e2e] DATABASE_URI is not set: admin test accounts skipped.");
    return;
  }

  assertLocalDatabase(process.env.DATABASE_URI, "to create the E2E test accounts");

  const { getPayload } = await import("payload");
  const { default: config } = await import("../payload.config");
  let payload: Payload;
  try {
    payload = await getPayload({ config });
  } catch (error) {
    if (process.env.CI) throw error;
    console.warn("[e2e] Database unreachable (run `npm run db:up` and `npm run migrate`): admin test accounts skipped.");
    return;
  }

  try {
    await upsertTestAccounts(payload);
  } catch (error) {
    if (process.env.CI) throw error;
    console.warn("[e2e] Could not create the admin test accounts (is the database migrated? npm run migrate):", error);
  } finally {
    await payload.destroy();
  }
}

type Payload = Awaited<ReturnType<typeof import("payload").getPayload>>;

/** Creates each test account, or resets its password, role and lockout when it exists. */
async function upsertTestAccounts(payload: Payload): Promise<void> {
  for (const { email, role } of [E2E_USERS.admin, E2E_USERS.editor]) {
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
