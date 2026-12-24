import { APIError, type CollectionBeforeOperationHook, type PayloadRequest } from "payload";
import { getServerEnv } from "../../lib/env";
import { clientIp, clientKey, hashClientKey } from "../../lib/security/clientKey";
import { FORGOT_PASSWORD_LIMITED, LOGIN_LIMITED } from "./messages";

/** Rows of `login_attempts` are kept at most 30 days (NFR-014). */
export const ATTEMPT_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

export interface Limit {
  /** Kept apart inside the HMAC, so both limits share the table without a schema field. */
  bucket: string;
  max: number;
  windowMs: number;
  message: string;
}

/** NFR-042: at most 20 login attempts per client in 10 minutes. */
export const LOGIN_LIMIT = {
  bucket: "login",
  max: 20,
  windowMs: 10 * 60 * 1000,
  message: LOGIN_LIMITED,
  retentionMs: ATTEMPT_RETENTION_MS,
} as const;

/**
 * "Zaboravljena lozinka" sends an email to an existing account on every request: at most 5 per
 * client and hour, so nobody can flood the owner's inbox or use up the SMTP quota the order
 * notifications share (Phase 7.3 review MAJOR 3, approved 2026-12-22).
 */
export const FORGOT_PASSWORD_LIMIT = {
  bucket: "forgot-password",
  max: 5,
  windowMs: 60 * 60 * 1000,
  message: FORGOT_PASSWORD_LIMITED,
} as const;

/**
 * Per-client limits on the anonymous auth operations (NFR-042, NFR-050), in addition to the account
 * lockout of NFR-010: `login` (the admin form posts to `/api/users/login`) and `forgotPassword`.
 * Each HTTP request is counted before Payload checks anything; Local API calls (server code, no
 * client) are not limited.
 */
export const limitAuthAttempts: CollectionBeforeOperationHook = async ({ args, operation, req }) => {
  if (req.payloadAPI === "local") return args;
  if (operation === "login") await enforce(req, LOGIN_LIMIT);
  if (operation === "forgotPassword") await enforce(req, FORGOT_PASSWORD_LIMIT);
  return args;
};

/**
 * Counts first and records the attempt only while under the limit, so a client that keeps sending
 * requests after the 429 adds no rows (review MAJOR 2); the count after the insert keeps parallel
 * requests from slipping past the limit. The rows are written without `req`, outside the
 * operation's transaction: a failed login rolls its transaction back, and the attempt must count.
 */
export async function enforce(req: PayloadRequest, limit: Limit): Promise<void> {
  const { IP_HASH_SECRET, TRUSTED_IP_HEADER } = getServerEnv();
  if (!IP_HASH_SECRET) throw new Error("IP_HASH_SECRET is required for the login limit (lib/env.ts).");
  const key = clientKey(clientIp(req.headers, TRUSTED_IP_HEADER));
  const ipHash = hashClientKey(`${limit.bucket}:${key}`, IP_HASH_SECRET);
  const now = Date.now();
  const { payload } = req;
  const recent = () =>
    payload.count({
      collection: "login_attempts",
      where: {
        and: [{ ipHash: { equals: ipHash } }, { createdAt: { greater_than: new Date(now - limit.windowMs).toISOString() } }],
      },
      overrideAccess: true,
    });

  await payload.delete({
    collection: "login_attempts",
    where: { createdAt: { less_than: new Date(now - ATTEMPT_RETENTION_MS).toISOString() } },
    overrideAccess: true,
  });
  if ((await recent()).totalDocs >= limit.max) throw new APIError(limit.message, 429, undefined, true);
  await payload.create({ collection: "login_attempts", data: { ipHash }, overrideAccess: true });
  if ((await recent()).totalDocs > limit.max) throw new APIError(limit.message, 429, undefined, true);
}
