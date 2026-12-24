import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * The "second factor confirmed" marker (Phase 7.4 D3): a signed cookie bound to one user and one
 * Payload login session (`sid`). Logging out removes the session and a new login gets a new one,
 * so either needs a new code; `seed -- totp` clears every session of the account. Pure: the key
 * comes from the caller (`deriveKey(payload.secret, …)`).
 */

export const SECOND_FACTOR_COOKIE = "pregmat-2fa";
/** A working day; the Payload session itself may end sooner, which also ends this marker. */
export const SECOND_FACTOR_MAX_AGE_SECONDS = 8 * 60 * 60;

interface Binding {
  userId: number | string;
  sid: string;
}

function signature(key: Buffer, { userId, sid }: Binding, expiresAt: number): Buffer {
  return createHmac("sha256", key).update(`v1|${String(userId)}|${sid}|${expiresAt}`).digest();
}

/** `<expires (ms)>.<signature>`; the user and session are not repeated in the value. */
export function signSecondFactor(binding: Binding, nowMs: number, key: Buffer): string {
  const expiresAt = nowMs + SECOND_FACTOR_MAX_AGE_SECONDS * 1000;
  return `${expiresAt}.${signature(key, binding, expiresAt).toString("base64url")}`;
}

export function verifySecondFactor(value: string | undefined, binding: Binding, nowMs: number, key: Buffer): boolean {
  if (!value || !binding.sid) return false;
  const match = /^(\d{13,16})\.([A-Za-z0-9_-]{43})$/.exec(value);
  if (!match) return false;
  const expiresAt = Number(match[1]);
  if (!(expiresAt > nowMs)) return false;
  const given = Buffer.from(match[2]!, "base64url");
  const expected = signature(key, binding, expiresAt);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Reads one cookie from a `Cookie` header without a cookie library. */
export function readCookie(header: string | null | undefined, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index === -1) continue;
    if (part.slice(0, index).trim() === name) return part.slice(index + 1).trim();
  }
  return undefined;
}

/** The `Set-Cookie` value; `Secure` follows the Payload session cookie (https sites). */
export function secondFactorSetCookie(value: string, secure: boolean): string {
  const parts = [
    `${SECOND_FACTOR_COOKIE}=${value}`,
    "Path=/",
    `Max-Age=${SECOND_FACTOR_MAX_AGE_SECONDS}`,
    "HttpOnly",
    "SameSite=Lax",
  ];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}
