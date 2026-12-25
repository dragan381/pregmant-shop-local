import { headers } from "next/headers";
import { getServerEnv } from "@/lib/env";
import {
  hasPrelaunchAccess,
  isFirstUserPath,
  isProtectionActive,
  prelaunchUnauthorizedResponse,
  requestHasPrelaunchAccess,
} from "./prelaunch";

/**
 * The direct pre-launch checks of ADR-008.4, for the entry points that `proxy.ts` already guards:
 * they repeat the check so that a proxy bypass still finds nothing open (CVE-2025-29927).
 */

/**
 * For Server Components, layouts and Server Actions (request headers through `next/headers`).
 * With the protection off it does not read the headers, so it also works outside a request.
 */
export async function currentRequestHasPrelaunchAccess(): Promise<boolean> {
  const env = getServerEnv();
  if (!isProtectionActive(env)) return true;
  return hasPrelaunchAccess((await headers()).get("authorization"), env);
}

/**
 * Wraps a route handler (the Payload REST routes, the cart check): 401 without the credentials, and
 * 404 for Payload's first-user registration while the protection is on, as in proxy.ts.
 */
export function withPrelaunchGuard<Args extends unknown[]>(
  handler: (request: Request, ...args: Args) => Promise<Response> | Response,
): (request: Request, ...args: Args) => Promise<Response> {
  return async (request, ...args) => {
    if (!requestHasPrelaunchAccess(request.headers)) return prelaunchUnauthorizedResponse();
    if (isProtectionActive(getServerEnv()) && isFirstUserPath(new URL(request.url).pathname)) {
      return new Response(null, { status: 404 });
    }
    return handler(request, ...args);
  };
}

/** Payload's admin Server Function runs without the layout, so it repeats the check (review MINOR 5). */
export async function assertCurrentRequestHasPrelaunchAccess(): Promise<void> {
  if (!(await currentRequestHasPrelaunchAccess())) throw new Error("Forbidden");
}
