import { APIError, type Endpoint, type Payload, type PayloadRequest } from "payload";
import { getServerEnv } from "../../lib/env";
import { hashClientKey } from "../../lib/security/clientKey";
import {
  SECOND_FACTOR_COOKIE,
  readCookie,
  secondFactorSetCookie,
  signSecondFactor,
  verifySecondFactor,
} from "../../lib/security/secondFactorCookie";
import { decryptSecret, deriveKey, encryptSecret } from "../../lib/security/secretBox";
import { generateTotpSecret, normaliseCode, otpauthUri, verifyTotp } from "../../lib/security/totp";
import { enforce, type Limit } from "../hooks/loginLimit";
import {
  TOTP_CODE_FORMAT,
  TOTP_CODE_USED,
  TOTP_LOCKED,
  TOTP_NOT_ENROLLED,
  TOTP_SECRET_UNREADABLE,
  TOTP_SESSION_EXPIRED,
  TOTP_TOO_MANY_REQUESTS,
  TOTP_WRONG_CODE,
} from "../hooks/messages";

/**
 * Second factor for admin accounts (NFR-055, ADR-008.9; Phase 7.4 D1–D5).
 *
 * - Every Administrator, and an Editor whose code the developer switched on, must confirm each login
 *   with a code from an authenticator app. Until then the account counts as no staff at all in
 *   `cms/access` (fail-closed): no admin views, no REST data, no globals. Payload sends such a
 *   session to its "unauthorized" route, which is the Serbian "Potvrda prijave" page
 *   (`cms/components/SecondFactorView.tsx`).
 * - A correct code sets a signed cookie bound to the user and the Payload login session.
 * - The secret is stored encrypted and set up only from the command line (`seed -- totp`).
 */

export const TOTP_ISSUER = "PREGMAT";
const SECRET_PURPOSE = "totp-secret";
const SESSION_PURPOSE = "totp-session";

/** NFR-055: 5 wrong codes lock the code check of that account for 10 minutes. */
export const WRONG_CODE_LIMIT = { max: 5, windowMs: 10 * 60 * 1000, lockMs: 10 * 60 * 1000 } as const;

/** Per client, in addition to the per-account lock: one address cannot try many accounts. */
export const CODE_CHECK_LIMIT: Limit = {
  bucket: "totp",
  max: 20,
  windowMs: 10 * 60 * 1000,
  message: TOTP_TOO_MANY_REQUESTS,
};

/** The slice of `req.user` this module reads. Payload sets `_sid` and `_strategy` on a user it authenticated. */
export interface SecondFactorUser {
  id: number | string;
  role?: string | null;
  totpEnabled?: boolean | null;
  collection?: string;
  _sid?: string;
  _strategy?: string;
}

type RequestLike = Pick<PayloadRequest, "headers" | "payload" | "user">;

/** Administrators always; an Editor only when the developer switched the code on (D2). */
export function needsSecondFactor(user: Pick<SecondFactorUser, "role" | "totpEnabled"> | null | undefined): boolean {
  return user?.role === "admin" || user?.totpEnabled === true;
}

const secretKey = (payload: Pick<Payload, "secret">) => deriveKey(payload.secret, SECRET_PURPOSE);
const sessionKey = (payload: Pick<Payload, "secret">) => deriveKey(payload.secret, SESSION_PURPOSE);

const checked = new WeakMap<object, { user: unknown; ok: boolean }>();

/**
 * Whether the request's user has nothing (more) to confirm. A user that server code hands to the
 * Local API carries no `_strategy` and is trusted, like `overrideAccess`; only a user Payload
 * authenticated from the request (cookie or `Authorization` header) must show the cookie.
 */
export function isSecondFactorSatisfied(req: RequestLike): boolean {
  const user = req.user as SecondFactorUser | null | undefined;
  if (!user || !user._strategy || !needsSecondFactor(user)) return true;
  const cached = checked.get(req);
  if (cached?.user === user) return cached.ok;
  const value = readCookie(req.headers?.get("cookie"), SECOND_FACTOR_COOKIE);
  const ok = verifySecondFactor(value, { userId: user.id, sid: user._sid ?? "" }, Date.now(), sessionKey(req.payload));
  checked.set(req, { user, ok });
  return ok;
}

/** `req.user` when it may use its role, otherwise `null` (treated like a visitor by the access rules). */
export function confirmedUser<U>(req: { user?: U | null } & Omit<RequestLike, "user">): U | null {
  const user = req.user ?? null;
  return user !== null && isSecondFactorSatisfied(req as RequestLike) ? user : null;
}

/** The stored secret in clear, or `null` when none is set up. */
export async function readTotpSecret(payload: Payload, userId: number | string): Promise<string | null> {
  const doc = await payload.findByID({ collection: "users", id: userId, depth: 0, overrideAccess: true, showHiddenFields: true });
  return doc.totpSecret ? decryptSecret(doc.totpSecret, secretKey(payload)) : null;
}

/**
 * Logs the account out everywhere: Payload keeps the login sessions on the user record, and a
 * session that is gone also voids every second-factor cookie bound to it.
 */
export async function endAllSessions(payload: Payload, userId: number | string): Promise<void> {
  await payload.db.updateOne({ collection: "users", id: userId, data: { sessions: [] }, returning: false });
}

/**
 * Stores `secret` (base32) encrypted, switches the code on and ends every session of the account.
 * `enrollTotp` uses it with a new secret; the E2E setup with its known test secret.
 */
export async function setTotpSecret(payload: Payload, userId: number | string, secret: string): Promise<void> {
  // Sessions first: if the second write failed, the account is logged out with its old secret,
  // never left with old sessions that skip the new one (review NIT 11).
  await endAllSessions(payload, userId);
  await payload.update({
    collection: "users",
    id: userId,
    data: { totpSecret: encryptSecret(secret, secretKey(payload)), totpEnabled: true },
    overrideAccess: true,
  });
}

/**
 * Sets up (or replaces) the account's secret and returns it once with its `otpauth://` link
 * (`seed -- totp`, `seed -- admin`). Replacing it ends every session of the account.
 */
export async function enrollTotp(payload: Payload, userId: number | string): Promise<{ secret: string; uri: string }> {
  const user = await payload.findByID({ collection: "users", id: userId, depth: 0, overrideAccess: true });
  const secret = generateTotpSecret();
  await setTotpSecret(payload, userId, secret);
  return { secret, uri: otpauthUri({ secret, account: user.email, issuer: TOTP_ISSUER }) };
}

/** Switches the code off for an Editor (`seed -- totp-off`); never for an Administrator (NFR-055). */
export async function disableTotp(payload: Payload, userId: number | string): Promise<void> {
  const user = await payload.findByID({ collection: "users", id: userId, depth: 0, overrideAccess: true });
  if (user.role === "admin") throw new Error("An Administrator must keep the second factor (NFR-055).");
  await endAllSessions(payload, userId);
  await payload.update({ collection: "users", id: userId, data: { totpSecret: null, totpEnabled: false }, overrideAccess: true });
}

/** Rows of `login_attempts` under one HMAC key, so per-account state needs no new table. */
function bucket(kind: "fail" | "lock" | "used", userId: number | string, extra = ""): string {
  const { IP_HASH_SECRET } = getServerEnv();
  if (!IP_HASH_SECRET) throw new Error("IP_HASH_SECRET is required for the code check (lib/env.ts).");
  return hashClientKey(`totp-${kind}:user:${String(userId)}${extra}`, IP_HASH_SECRET);
}

async function countSince(payload: Payload, ipHash: string, sinceMs: number): Promise<number> {
  const { totalDocs } = await payload.count({
    collection: "login_attempts",
    where: { and: [{ ipHash: { equals: ipHash } }, { createdAt: { greater_than: new Date(sinceMs).toISOString() } }] },
    overrideAccess: true,
  });
  return totalDocs;
}

const record = (payload: Payload, ipHash: string) =>
  payload.create({ collection: "login_attempts", data: { ipHash }, overrideAccess: true });

/** True while the account's code check is locked (5 wrong codes, then 10 minutes). */
export async function isCodeCheckLocked(payload: Payload, userId: number | string, nowMs = Date.now()): Promise<boolean> {
  return (await countSince(payload, bucket("lock", userId), nowMs - WRONG_CODE_LIMIT.lockMs)) > 0;
}

/**
 * Records the attempt before the code is checked, then counts (as `enforce` does): of any number
 * of parallel requests, at most `max` see a count within the limit, so the lock cannot be beaten by
 * sending many codes at once (review MAJOR 1). A correct code removes the account's attempt rows.
 */
async function claimAttempt(payload: Payload, userId: number | string, nowMs: number): Promise<number> {
  const attempts = bucket("fail", userId);
  await record(payload, attempts);
  return countSince(payload, attempts, nowMs - WRONG_CODE_LIMIT.windowMs);
}

async function lockCodeCheck(payload: Payload, userId: number | string): Promise<void> {
  await record(payload, bucket("lock", userId));
  await payload.delete({ collection: "login_attempts", where: { ipHash: { equals: bucket("fail", userId) } }, overrideAccess: true });
}

/**
 * Claims a step for a correct code: refused when that step, or a later one, was accepted before
 * (RFC 6238 §5.2), including by a request running at the same moment (insert first, then count).
 * The two steps before it are marked too, so an unused older code is not accepted afterwards.
 */
async function claimStep(payload: Payload, userId: number | string, step: number, nowMs: number): Promise<boolean> {
  const used = bucket("used", userId, `:${step}`);
  await record(payload, used);
  if ((await countSince(payload, used, nowMs - REPLAY_MEMORY_MS)) > 1) return false;
  for (const older of [step - 1, step - 2]) await record(payload, bucket("used", userId, `:${older}`));
  return true;
}

/** A code is valid for at most three 30-second steps; five minutes of memory is plenty. */
const REPLAY_MEMORY_MS = 5 * 60 * 1000;

const json = (status: number, body: Record<string, unknown>, headers?: HeadersInit) =>
  Response.json(body, { status, headers });

async function readCode(req: PayloadRequest): Promise<unknown> {
  if (typeof req.json !== "function") return undefined;
  const body: unknown = await req.json().catch(() => undefined);
  return typeof body === "object" && body !== null ? (body as { code?: unknown }).code : undefined;
}

/**
 * `POST /api/users/totp/verify` with `{ code }`, called by the "Potvrda prijave" page. Needs the
 * Payload session (cookie, so Payload's CSRF origin check applies); answers `{ ok: true }` with the
 * second-factor cookie, or `{ message }` in Serbian.
 */
export const verifyCodeEndpoint: Endpoint = {
  path: "/totp/verify",
  method: "post",
  handler: async (req) => {
    const user = req.user as SecondFactorUser | null;
    if (!user || user.collection !== "users" || !user._sid) return json(401, { message: TOTP_SESSION_EXPIRED });
    try {
      await enforce(req, CODE_CHECK_LIMIT);
    } catch (error) {
      if (error instanceof APIError) return json(error.status, { message: error.message });
      throw error;
    }
    const { payload } = req;
    let secret: string | null;
    try {
      secret = await readTotpSecret(payload, user.id);
    } catch (error) {
      // Typically PAYLOAD_SECRET changed since the setup: the stored value cannot be decrypted.
      payload.logger.error({ err: error, msg: "Second factor secret could not be decrypted", userId: user.id });
      return json(500, { message: TOTP_SECRET_UNREADABLE });
    }
    if (!secret) return json(400, { message: TOTP_NOT_ENROLLED });
    if (await isCodeCheckLocked(payload, user.id)) return json(429, { message: TOTP_LOCKED });
    // Something that is not six digits cannot be a guess, so it does not use up an attempt (review MINOR 5).
    const code = normaliseCode(await readCode(req));
    if (code === null) return json(400, { message: TOTP_CODE_FORMAT });

    const now = Date.now();
    const attempts = await claimAttempt(payload, user.id, now);
    if (attempts > WRONG_CODE_LIMIT.max) {
      await lockCodeCheck(payload, user.id);
      return json(429, { message: TOTP_LOCKED });
    }
    const step = verifyTotp(secret, code, now);
    if (step === null) {
      if (attempts < WRONG_CODE_LIMIT.max) return json(400, { message: TOTP_WRONG_CODE });
      await lockCodeCheck(payload, user.id);
      return json(429, { message: TOTP_LOCKED });
    }
    // A code is accepted once: someone who watched it being typed cannot reuse it in its 90 seconds.
    if (!(await claimStep(payload, user.id, step, now))) return json(400, { message: TOTP_CODE_USED });
    await payload.delete({ collection: "login_attempts", where: { ipHash: { equals: bucket("fail", user.id) } }, overrideAccess: true });

    const value = signSecondFactor({ userId: user.id, sid: user._sid }, now, sessionKey(payload));
    const secure = payload.collections.users.config.auth.cookies.secure === true;
    return json(200, { ok: true }, { "Set-Cookie": secondFactorSetCookie(value, secure) });
  },
};
