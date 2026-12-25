import { NextResponse, type NextRequest } from "next/server";
import { getServerEnv } from "@/lib/env";
import { notFoundTitle, requestLengthRequired, requestTooLarge } from "@/lib/messages/sr";
import { ORDER_LIMITS } from "@/lib/orders/limits";
import { buildCsp, pageShowsMap, securityHeaders } from "@/lib/security/csp";
import {
  hasPrelaunchAccess,
  isExemptRequest,
  isFirstUserPath,
  isProtectionActive,
  prelaunchUnauthorizedResponse,
  ROBOTS_HEADER,
} from "@/lib/security/prelaunch";

/**
 * Runs before every request (Next 16 "proxy", Node.js runtime; ADR-008.3 to ADR-008.5):
 * 1. Pre-launch protection (FR-105, FR-142; Phase 7b): on a closed environment every request
 *    without the Basic credentials gets 401, except `GET /robots.txt` and `GET /health`, and every
 *    response carries `X-Robots-Tag: noindex, nofollow`. The Payload first-user screen answers 404
 *    there even with the credentials (the first Administrator comes from `npm run seed -- admin`).
 * 2. Body limit for the shop (NFR-041): every POST outside /admin and /api (the order Server Action,
 *    or a no-JavaScript form post to any page) must declare its length, and at most 100 KB. Actions
 *    resolve by id, not by path, so the path does not matter. A missing length gets 411: browsers
 *    always send one, while a chunked request or an action forwarded by Next from an /admin path
 *    (Next strips the length when it forwards) would otherwise skip the limit (Phase 7.3 review
 *    MAJOR 1, a deviation from ADR-008.5). The Payload admin's own server functions post under
 *    /admin and Payload's REST under /api, both with Next's or Payload's own limits.
 * 3. A fresh CSP nonce for Next.js to put on its scripts, and every security header of NFR-038,
 *    read from the environment at request time (HSTS, `CSP_MODE`), never baked in at build.
 *
 * No `matcher`: the proxy runs on every request, files, `/_next/static` and `/api/media/file/*`
 * included, so the protection and the headers cover them too.
 */
export function proxy(request: NextRequest): NextResponse {
  const env = getServerEnv();
  const headers = securityHeaderList(request, env);
  const protectionActive = isProtectionActive(env);

  const finish = (response: NextResponse) => {
    for (const [name, value] of headers.list) response.headers.set(name, value);
    if (protectionActive) response.headers.set(ROBOTS_HEADER.name, ROBOTS_HEADER.value);
    return response;
  };

  if (protectionActive) {
    const refusal = prelaunchRefusal(request, env);
    if (refusal) return finish(refusal);
  }

  const bodyRefusal = bodyLimitRefusal(request);
  if (bodyRefusal) return finish(textResponse(bodyRefusal.message, bodyRefusal.status));

  // Next.js reads the nonce from the request's CSP header and adds it to its scripts.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("Content-Security-Policy", headers.csp);
  return finish(NextResponse.next({ request: { headers: requestHeaders } }));
}

function securityHeaderList(request: NextRequest, env: ReturnType<typeof getServerEnv>) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = buildCsp({
    nonce,
    isDev: process.env.NODE_ENV === "development",
    mapEnabled: pageShowsMap(request.nextUrl.pathname),
    upgradeInsecureRequests: (env.SITE_URL ?? "").startsWith("https://"),
  });
  const list = securityHeaders({ csp, cspMode: env.CSP_MODE ?? "enforce", hsts: env.HSTS_ENABLED === "1" });
  return { csp, list };
}

function textResponse(message: string, status: number): NextResponse {
  return new NextResponse(message, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

function isUnder(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function prelaunchRefusal(request: NextRequest, env: ReturnType<typeof getServerEnv>): NextResponse | null {
  const { pathname } = request.nextUrl;
  if (isFirstUserPath(pathname)) return textResponse(`${notFoundTitle}.`, 404);
  if (isExemptRequest(request.method, pathname)) return null;
  if (hasPrelaunchAccess(request.headers.get("authorization"), env)) return null;
  const unauthorized = prelaunchUnauthorizedResponse();
  return new NextResponse(unauthorized.body, { status: unauthorized.status, headers: unauthorized.headers });
}

function bodyLimitRefusal(request: NextRequest): { status: 411 | 413; message: string } | null {
  if (request.method !== "POST") return null;
  const { pathname } = request.nextUrl;
  if (isUnder(pathname, "/admin") || isUnder(pathname, "/api")) return null;
  const declared = request.headers.get("content-length");
  if (declared === null || declared.trim() === "") return { status: 411, message: requestLengthRequired };
  const length = Number(declared);
  if (!Number.isFinite(length) || length < 0) return { status: 411, message: requestLengthRequired };
  return length > ORDER_LIMITS.maxBodyBytes ? { status: 413, message: requestTooLarge } : null;
}
