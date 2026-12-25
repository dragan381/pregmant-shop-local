import config from "@payload-config";
import { sql, type PostgresAdapter } from "@payloadcms/db-postgres";
import { getPayload } from "payload";

// Always live: the uptime probe and the container HEALTHCHECK must see the current state.
export const dynamic = "force-dynamic";

/**
 * Long enough for a cold Payload start plus the query (Cloud Run and Neon both scale to zero on
 * the preview), short enough that a stuck database answers 503. Re-check in spike H2.
 */
const DATABASE_TIMEOUT_MS = 8_000;
const NO_STORE = { "Cache-Control": "no-store" };
const TIMEOUT = "timeout";

/**
 * `GET /health` (FR-144, NFR-008, NFR-025): 200 when the database answers a trivial query, else
 * 503. Readable without the pre-launch credentials, so the body names no product, order, customer
 * or configuration data, and an error is logged, never returned.
 */
export async function GET(): Promise<Response> {
  try {
    await withTimeout(pingDatabase(), DATABASE_TIMEOUT_MS);
    return Response.json({ status: "ok" }, { headers: NO_STORE });
  } catch (error) {
    console.error(JSON.stringify({ level: "error", event: "health_check_failed", ...describeFailure(error) }));
    return Response.json({ status: "error" }, { status: 503, headers: NO_STORE });
  }
}

export const HEAD = GET;

async function pingDatabase(): Promise<void> {
  const payload = await getPayload({ config });
  // `payload.db` is typed as the generic adapter; this app always runs the Postgres one (payload.config.ts).
  const db = payload.db as unknown as Pick<PostgresAdapter, "drizzle">;
  await db.drizzle.execute(sql`select 1`);
}

/** A name and a code (ECONNREFUSED, 28P01, …) only: a message could hold the host or the user. */
function describeFailure(error: unknown): { reason: string; code?: string } {
  if (!(error instanceof Error)) return { reason: "unknown" };
  const reason = error.message === TIMEOUT ? TIMEOUT : error.name;
  const code = (error as { code?: unknown }).code;
  return typeof code === "string" ? { reason, code } : { reason };
}

function withTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(TIMEOUT)), ms);
  });
  return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
}
