/**
 * Test tooling writes to the database it is given: the integration tests wipe theirs and the E2E
 * setup creates accounts with a password committed in the repo. Outside CI that database must be
 * on this machine (review MAJOR 4), because `.env.local` may point at the preview or production
 * database while the developer seeds it (ADR-005). Errors name the variable, never its value.
 */
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

export function assertLocalDatabase(databaseUri: string, purpose: string): void {
  if (process.env.CI) return;
  let host: string;
  try {
    host = new URL(databaseUri).hostname;
  } catch {
    throw new Error(`DATABASE_URI is not a valid URL (${purpose}).`);
  }
  if (!LOCAL_HOSTS.has(host)) {
    throw new Error(
      `DATABASE_URI does not point at a database on this machine; refusing ${purpose}. ` +
        "Point .env.local at the docker-compose.dev.yml Postgres (npm run db:up).",
    );
  }
}
