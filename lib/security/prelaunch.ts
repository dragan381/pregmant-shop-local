import { createHash, timingSafeEqual } from "node:crypto";
import { getServerEnv } from "@/lib/env";
import { prelaunchClosed } from "@/lib/messages/sr";

/**
 * Pre-launch protection (FR-105, FR-142 to FR-144, US-019; plan §2.4 matrix, ADR-008.4).
 *
 * Fail closed: the protection is off only on a local or CI run, or on production with
 * `PRELAUNCH_PROTECTION` set to exactly `off` at the go-live action. A missing or unknown
 * `APP_ENV` keeps it on, and so does a preview, whatever its switch says. Missing credentials
 * never switch it off: they only mean nobody gets in.
 *
 * `proxy.ts` applies it to every request; the direct calls in the order Server Action, the Payload
 * REST routes, the cart check and both root layouts repeat the check, because a proxy bypass has
 * happened before (CVE-2025-29927) and layouts do not run for route handlers or Server Actions.
 */

export interface ProtectionEnv {
  APP_ENV?: string;
  PRELAUNCH_PROTECTION?: string;
  PRELAUNCH_USER?: string;
  PRELAUNCH_PASSWORD?: string;
}

/** Response header that keeps every answer out of search indexes while the protection is on (FR-142). */
export const ROBOTS_HEADER = { name: "X-Robots-Tag", value: "noindex, nofollow" } as const;

/** The only requests a stranger may make while the protection is on (FR-143, FR-144). */
const EXEMPT_PATHS: ReadonlySet<string> = new Set(["/robots.txt", "/health"]);

export function isProtectionActive(env: ProtectionEnv): boolean {
  if (env.APP_ENV === "local" || env.APP_ENV === "ci") return false;
  if (env.APP_ENV === "production" && env.PRELAUNCH_PROTECTION === "off") return false;
  return true;
}

export function isExemptRequest(method: string, pathname: string): boolean {
  return (method === "GET" || method === "HEAD") && EXEMPT_PATHS.has(pathname);
}

/** Paths that create the first account through the admin; never usable on a closed environment. */
const FIRST_USER_PATHS = ["/admin/create-first-user", "/api/users/first-register"];

/**
 * Payload matches its routes case-insensitively and on decoded segments, so the first-user check
 * compares a decoded, lower-cased path with repeated slashes collapsed (`/admin/Create-First-User`,
 * `/admin/create%2Dfirst-user`; Phase 7b review MAJOR 1). A path that cannot be decoded matches no
 * route in Next or Payload.
 */
export function isFirstUserPath(pathname: string): boolean {
  let normalised: string;
  try {
    normalised = decodeURIComponent(pathname).toLowerCase().replace(/\/{2,}/g, "/");
  } catch {
    return false;
  }
  return FIRST_USER_PATHS.some((path) => normalised === path || normalised.startsWith(`${path}/`));
}

/** True when the protection is off, or the `Authorization` header holds the pre-launch credentials. */
export function hasPrelaunchAccess(authorization: string | null, env: ProtectionEnv): boolean {
  if (!isProtectionActive(env)) return true;
  const { PRELAUNCH_USER: user, PRELAUNCH_PASSWORD: password } = env;
  if (!user || !password) return false;
  const given = parseBasicCredentials(authorization);
  if (!given) return false;
  // Both comparisons always run, so the timing does not tell which part was wrong.
  const userMatches = constantTimeEquals(given.user, user);
  const passwordMatches = constantTimeEquals(given.password, password);
  return userMatches && passwordMatches;
}

/** The direct check of ADR-008.4, for code that has the request headers but not the proxy's verdict. */
export function requestHasPrelaunchAccess(headers: Headers): boolean {
  return hasPrelaunchAccess(headers.get("authorization"), getServerEnv());
}

/** 401 with a Basic challenge and the Serbian notice (FR-105); the caller adds the security headers. */
export function prelaunchUnauthorizedResponse(): Response {
  return new Response(prelaunchClosed, {
    status: 401,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "WWW-Authenticate": 'Basic realm="PREGMAT", charset="UTF-8"',
      "Cache-Control": "no-store",
      [ROBOTS_HEADER.name]: ROBOTS_HEADER.value,
    },
  });
}

export function parseBasicCredentials(authorization: string | null): { user: string; password: string } | null {
  if (!authorization) return null;
  const match = /^Basic\s+([A-Za-z0-9+/]+={0,2})\s*$/i.exec(authorization);
  if (!match) return null;
  const decoded = Buffer.from(match[1]!, "base64").toString("utf8");
  const separator = decoded.indexOf(":");
  if (separator < 0) return null;
  return { user: decoded.slice(0, separator), password: decoded.slice(separator + 1) };
}

/** Hashing first gives both sides the same length, which `timingSafeEqual` requires. */
function constantTimeEquals(given: string, expected: string): boolean {
  const digest = (value: string) => createHash("sha256").update(value, "utf8").digest();
  return timingSafeEqual(digest(given), digest(expected));
}
