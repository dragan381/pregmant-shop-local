import { existsSync } from "node:fs";
import { assertLocalDatabase } from "../tests/localDatabase";

export type LocalPayload = import("payload").BasePayload;

/**
 * Runs `task` with the Payload Local API on the database the app under test uses (plan §5), for
 * the E2E global setup and teardown. Refuses preview and production and any database not on this
 * machine. In CI a database is required; locally a missing or unreachable one only logs a warning,
 * so the storefront specs (which read no database before Phase 9) still run.
 */
export async function withLocalPayload(purpose: string, task: (payload: LocalPayload) => Promise<void>): Promise<void> {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  const appEnv = process.env.APP_ENV;
  if (appEnv === "preview" || appEnv === "production") {
    throw new Error(`E2E test data must never be written on APP_ENV=${appEnv}.`);
  }
  if (!process.env.DATABASE_URI) {
    if (process.env.CI) throw new Error(`DATABASE_URI is required ${purpose} in CI.`);
    console.warn(`[e2e] DATABASE_URI is not set: skipped ${purpose}.`);
    return;
  }

  assertLocalDatabase(process.env.DATABASE_URI, purpose);

  const { BasePayload } = await import("payload");
  const { default: config } = await import("../payload.config");
  let payload: LocalPayload;
  try {
    // A fresh instance, not `getPayload()`: that one is cached per process and returns the
    // instance the global setup already destroyed when the global teardown asks again.
    payload = await new BasePayload().init({ config });
  } catch (error) {
    if (process.env.CI) throw error;
    console.warn(`[e2e] Database unreachable (run \`npm run db:up\` and \`npm run migrate\`): skipped ${purpose}.`);
    return;
  }

  try {
    await task(payload);
  } catch (error) {
    if (process.env.CI) throw error;
    console.warn(`[e2e] Failed ${purpose} (is the database migrated? npm run migrate):`, error);
  } finally {
    await payload.destroy();
  }
}
