import { spawnSync } from "node:child_process";
import pg from "pg";
import { INT_DATABASE, loadIntEnv } from "./env";

/**
 * Creates the integration database when it is missing and applies the committed migrations with
 * the same `payload migrate` command CI and deployments run (never `push`), so the tests see the
 * schema production gets. (Payload reads `.ts` migrations only under its own CLI loader.)
 */
export default async function setup(): Promise<void> {
  const { adminUri, databaseUri } = loadIntEnv();
  const client = new pg.Client({ connectionString: adminUri });
  await client.connect();
  try {
    const { rowCount } = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [INT_DATABASE]);
    // CREATE DATABASE takes no bound parameters; the name is the constant above.
    if (rowCount === 0) await client.query(`CREATE DATABASE ${INT_DATABASE}`);
  } finally {
    await client.end();
  }

  const result = spawnSync("npx", ["payload", "migrate"], {
    env: { ...process.env, DATABASE_URI: databaseUri },
    encoding: "utf8",
    shell: process.platform === "win32",
  });
  if (result.status !== 0) {
    throw new Error(`payload migrate failed for ${INT_DATABASE}:\n${result.stdout}\n${result.stderr}`);
  }
}
