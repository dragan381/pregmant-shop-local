import { existsSync } from "node:fs";
import { assertLocalDatabase } from "../localDatabase";

/** Database the integration tests own (D2, plan Phase 8 brought forward): never the dev database. */
export const INT_DATABASE = "pregmat_int";

/**
 * Loads `.env.local` (values are never printed; Next's own loader skips it when NODE_ENV=test) and
 * points DATABASE_URI at the integration database on the same server. Variables already set, as in
 * CI, win over the file.
 */
export function loadIntEnv(): { databaseUri: string; adminUri: string } {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  const base = process.env.DATABASE_URI;
  if (!base) {
    throw new Error("DATABASE_URI is not set: add it to .env.local (see .env.example) and run `npm run db:up`.");
  }
  if (!process.env.PAYLOAD_SECRET) {
    throw new Error("PAYLOAD_SECRET is not set: add one of at least 32 characters to .env.local.");
  }
  assertLocalDatabase(base, "to create and wipe the integration database");
  const url = new URL(base);
  const adminUrl = new URL(base);
  adminUrl.pathname = "/postgres";
  url.pathname = `/${INT_DATABASE}`;
  process.env.DATABASE_URI = url.toString();
  // Mail from Payload (e.g. password resets) goes to the console, not to Mailpit, in these tests.
  delete process.env.SMTP_HOST;
  // The login limit (Phase 7.3) needs both; test values when .env.local has none.
  process.env.IP_HASH_SECRET ||= "int-test-ip-hash-secret"; // gitleaks:allow (test-only value)
  process.env.TRUSTED_IP_HEADER ||= "x-forwarded-for";
  return { databaseUri: url.toString(), adminUri: adminUrl.toString() };
}
