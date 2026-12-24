/**
 * Where "Potvrda prijave" sends the user after a correct code (NFR-055, Phase 7.4). Payload passes
 * the page the user wanted as `?redirect=/admin/collections/products`. Only a plain path inside the
 * admin is followed: never another host (`//evil`, `/\evil`), a scheme, a dot segment or a page
 * outside the admin; anything else opens the dashboard. Pure.
 */
export function adminTarget(redirectParam: unknown, adminRoute: string): string {
  const value = Array.isArray(redirectParam) ? (redirectParam as unknown[])[0] : redirectParam;
  if (typeof value !== "string" || !/^\/(?![/\\])[^\s\\]*$/.test(value)) return adminRoute;
  const path = value.split(/[?#]/, 1)[0]!;
  if (/(^|\/)\.\.?(\/|$)/.test(path) || /%2e|%2f|%5c/i.test(path)) return adminRoute;
  return path === adminRoute || path.startsWith(`${adminRoute}/`) ? value : adminRoute;
}
