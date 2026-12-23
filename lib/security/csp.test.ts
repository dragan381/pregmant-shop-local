import { describe, expect, it } from "vitest";
import { buildCsp, pageShowsMap, securityHeaders } from "./csp";

const base = { nonce: "abc123", isDev: false, mapEnabled: false, upgradeInsecureRequests: false };

describe("buildCsp (NFR-038, ADR-008.3)", () => {
  it("builds the production policy of NFR-038", () => {
    expect(buildCsp(base)).toBe(
      [
        "default-src 'self'",
        "script-src 'self' 'nonce-abc123' 'strict-dynamic'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob:",
        "font-src 'self' data:",
        "connect-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'none'",
      ].join("; "),
    );
  });

  it("allows eval and the HMR WebSocket only in development", () => {
    const dev = buildCsp({ ...base, isDev: true });
    expect(dev).toContain("script-src 'self' 'nonce-abc123' 'strict-dynamic' 'unsafe-eval'");
    expect(dev).toContain("connect-src 'self' ws: wss:");
    expect(buildCsp(base)).not.toMatch(/unsafe-eval|ws:/);
  });

  it("adds the map frame, the storage origin and the HTTPS upgrade only when asked", () => {
    const csp = buildCsp({ ...base, mapEnabled: true, upgradeInsecureRequests: true, storageOrigin: "https://cdn.example.test" });
    expect(csp).toContain("frame-src https://www.google.com");
    expect(csp).toContain("img-src 'self' data: blob: https://cdn.example.test");
    expect(csp.endsWith("upgrade-insecure-requests")).toBe(true);
  });

  it("never allows inline scripts", () => {
    expect(buildCsp({ ...base, isDev: true, mapEnabled: true })).not.toMatch(/script-src[^;]*unsafe-inline/);
  });
});

describe("pageShowsMap", () => {
  it.each([
    ["/kontakt", true],
    ["/kontakt/", true],
    ["/kontakt-x", false],
    ["/", false],
  ])("%s → %s", (path, expected) => {
    expect(pageShowsMap(path)).toBe(expected);
  });
});

describe("securityHeaders", () => {
  it("adds HSTS only when enabled and names the report-only header in that mode", () => {
    const names = (options: Parameters<typeof securityHeaders>[0]) => securityHeaders(options).map(([name]) => name);
    expect(names({ csp: "x", cspMode: "enforce", hsts: false })).not.toContain("Strict-Transport-Security");
    expect(names({ csp: "x", cspMode: "enforce", hsts: true })).toContain("Strict-Transport-Security");
    expect(names({ csp: "x", cspMode: "report-only", hsts: false })[0]).toBe("Content-Security-Policy-Report-Only");
  });
});
