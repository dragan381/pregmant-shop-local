/**
 * Content Security Policy and the other security headers (ADR-008.3, NFR-038). Pure: `proxy.ts`
 * supplies the nonce and the request-time environment, so the headers follow the running
 * environment instead of the build (HSTS, report-only mode).
 *
 * One policy serves the shop and the Payload admin: the admin's only un-nonced inline script (the
 * theme initialiser) is gone because `admin.theme` is fixed to "light" (Phase 7.3 D5).
 */

/** The only third-party frame: the Google Maps embed behind the consent button on /kontakt. */
export const MAP_FRAME_ORIGIN = "https://www.google.com";

export interface CspOptions {
  /** Fresh per request; Next.js adds it to its own scripts. */
  nonce: string;
  /** `next dev`: React needs `eval` for its debugging stacks, and HMR uses a WebSocket. */
  isDev: boolean;
  /** Allows the map iframe (only the contact page shows it). */
  mapEnabled: boolean;
  /**
   * Only when the site is served over HTTPS: over plain http (local and CI) WebKit would upgrade
   * every sub-request and the page would not load (spike S9).
   */
  upgradeInsecureRequests: boolean;
  /** Bucket origin, only if images are ever served straight from storage (ADR-008.3). */
  storageOrigin?: string;
}

export function buildCsp({ nonce, isDev, mapEnabled, upgradeInsecureRequests, storageOrigin }: CspOptions): string {
  const directives: [string, ...string[]][] = [
    ["default-src", "'self'"],
    ["script-src", "'self'", `'nonce-${nonce}'`, "'strict-dynamic'", ...(isDev ? ["'unsafe-eval'"] : [])],
    // NFR-038: inline styles are allowed (Radix, sonner and the Payload admin set them from
    // JavaScript); a nonce here would switch 'unsafe-inline' off.
    ["style-src", "'self'", "'unsafe-inline'"],
    ["img-src", "'self'", "data:", "blob:", ...(storageOrigin ? [storageOrigin] : [])],
    ["font-src", "'self'", "data:"],
    ["connect-src", "'self'", ...(isDev ? ["ws:", "wss:"] : [])],
    ...(mapEnabled ? [["frame-src", MAP_FRAME_ORIGIN] as [string, string]] : []),
    ["object-src", "'none'"],
    ["base-uri", "'self'"],
    ["form-action", "'self'"],
    ["frame-ancestors", "'none'"],
  ];
  if (upgradeInsecureRequests) directives.push(["upgrade-insecure-requests"]);
  return directives.map((parts) => parts.join(" ")).join("; ");
}

/** The contact page is the only one with the map (Phase 6, NFR-038 "frame-src only on /kontakt"). */
export function pageShowsMap(pathname: string): boolean {
  return pathname === "/kontakt" || pathname === "/kontakt/";
}

export type CspMode = "enforce" | "report-only";

export interface SecurityHeaderOptions {
  csp: string;
  cspMode: CspMode;
  /** `HSTS_ENABLED=1`, set on production only after TLS is verified (ADR-008.3, Phase 11c). */
  hsts: boolean;
}

/** HSTS without `includeSubDomains` and `preload` (the client has not confirmed every subdomain). */
export const HSTS_VALUE = "max-age=31536000";
export const PERMISSIONS_POLICY = "camera=(), microphone=(), geolocation=()";

/** Every response header of NFR-038, in one list for the proxy and the tests. */
export function securityHeaders({ csp, cspMode, hsts }: SecurityHeaderOptions): [string, string][] {
  return [
    [cspMode === "report-only" ? "Content-Security-Policy-Report-Only" : "Content-Security-Policy", csp],
    ["X-Content-Type-Options", "nosniff"],
    ["Referrer-Policy", "strict-origin-when-cross-origin"],
    ["Permissions-Policy", PERMISSIONS_POLICY],
    // For browsers without CSP frame-ancestors.
    ["X-Frame-Options", "DENY"],
    ...(hsts ? [["Strict-Transport-Security", HSTS_VALUE] as [string, string]] : []),
  ];
}
