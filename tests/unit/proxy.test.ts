import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetServerEnvCache } from "@/lib/env";
import { proxy } from "@/proxy";

// Phase 7.3 (ADR-008.3, ADR-008.5, NFR-038, NFR-041). Phase 7b adds the pre-launch cases.

const ORIGIN = "http://localhost:3000";

function request(path: string, init: { method?: string; headers?: Record<string, string> } = {}) {
  return new NextRequest(new URL(path, ORIGIN), { method: init.method ?? "GET", headers: init.headers });
}

function actionPost(path: string, bytes: number) {
  return request(path, {
    method: "POST",
    headers: { "next-action": "0123456789abcdef", "content-length": String(bytes), "content-type": "text/plain" },
  });
}

beforeEach(() => {
  vi.stubEnv("APP_ENV", "local");
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("IP_HASH_SECRET", "fake-value");
  vi.stubEnv("TRUSTED_IP_HEADER", "x-forwarded-for");
  vi.stubEnv("SITE_URL", ORIGIN);
  vi.stubEnv("HSTS_ENABLED", "");
  vi.stubEnv("CSP_MODE", "");
  resetServerEnvCache();
});

afterEach(() => {
  vi.unstubAllEnvs();
  resetServerEnvCache();
});

describe("security headers (NFR-038)", () => {
  it("sets every header and a nonce CSP on a page", () => {
    const response = proxy(request("/"));
    const csp = response.headers.get("content-security-policy")!;
    expect(csp).toMatch(/script-src 'self' 'nonce-[A-Za-z0-9+/=]+' 'strict-dynamic'/);
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).not.toContain("frame-src");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
    expect(response.headers.get("permissions-policy")).toBe("camera=(), microphone=(), geolocation=()");
    expect(response.headers.get("x-frame-options")).toBe("DENY");
    expect(response.headers.get("strict-transport-security")).toBeNull();
  });

  it("passes the same policy, with its nonce, to Next.js in the request headers", () => {
    const response = proxy(request("/"));
    const csp = response.headers.get("content-security-policy")!;
    expect(response.headers.get("x-middleware-request-content-security-policy")).toBe(csp);
  });

  it("uses a new nonce for every request", () => {
    const first = proxy(request("/")).headers.get("content-security-policy");
    const second = proxy(request("/")).headers.get("content-security-policy");
    expect(first).not.toBe(second);
  });

  it("allows the map frame on /kontakt only", () => {
    expect(proxy(request("/kontakt")).headers.get("content-security-policy")).toContain("frame-src https://www.google.com");
    expect(proxy(request("/o-nama")).headers.get("content-security-policy")).not.toContain("frame-src");
  });

  it("covers the admin, the API and static files too", () => {
    for (const path of ["/admin", "/api/products", "/_next/static/chunks/app.js", "/images/logo.png"]) {
      expect(proxy(request(path)).headers.get("content-security-policy"), path).toContain("default-src 'self'");
    }
  });

  it("sends HSTS only when HSTS_ENABLED=1, read at request time", () => {
    vi.stubEnv("HSTS_ENABLED", "1");
    resetServerEnvCache();
    expect(proxy(request("/")).headers.get("strict-transport-security")).toBe("max-age=31536000");
  });

  it("switches to report-only with CSP_MODE=report-only", () => {
    vi.stubEnv("CSP_MODE", "report-only");
    resetServerEnvCache();
    const response = proxy(request("/"));
    expect(response.headers.get("content-security-policy")).toBeNull();
    expect(response.headers.get("content-security-policy-report-only")).toContain("default-src 'self'");
  });

  it("upgrades insecure requests only on an https site", () => {
    expect(proxy(request("/")).headers.get("content-security-policy")).not.toContain("upgrade-insecure-requests");
    vi.stubEnv("SITE_URL", "https://pregmat.example.test");
    resetServerEnvCache();
    expect(proxy(request("/")).headers.get("content-security-policy")).toContain("upgrade-insecure-requests");
  });
});

describe("shop body limit (NFR-041, ADR-008.5)", () => {
  it("passes an action body of exactly 102,400 bytes", () => {
    expect(proxy(actionPost("/zahtev", 102_400)).status).toBe(200);
  });

  it("refuses an action body above 102,400 bytes with 413 and still sends the headers", async () => {
    const response = proxy(actionPost("/zahtev", 102_401));
    expect(response.status).toBe(413);
    expect(await response.text()).toBe("Zahtev je prevelik.");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("content-security-policy")).toContain("default-src 'self'");
  });

  it("applies on any path, because actions resolve by id (a replay to /)", () => {
    expect(proxy(actionPost("/", 200 * 1024)).status).toBe(413);
  });

  it("refuses a no-JavaScript form post above the limit too (review MINOR 9)", () => {
    const form = request("/zahtev", {
      method: "POST",
      headers: { "content-type": "multipart/form-data; boundary=x", "content-length": String(200 * 1024) },
    });
    expect(proxy(form).status).toBe(413);
  });

  it("refuses a POST without a declared length with 411 (chunked or forwarded; review MAJOR 1)", async () => {
    const chunked = request("/", { method: "POST", headers: { "next-action": "abc" } });
    const response = proxy(chunked);
    expect(response.status).toBe(411);
    expect(await response.text()).toBe("Zahtev nema navedenu veličinu.");
    expect(proxy(request("/", { method: "POST", headers: { "content-length": "abc" } })).status).toBe(411);
  });

  it("leaves the Payload admin's server functions and REST uploads to their own limits", () => {
    expect(proxy(actionPost("/admin/collections/products", 500 * 1024)).status).toBe(200);
    const upload = request("/api/media", { method: "POST", headers: { "content-length": String(9 * 1024 * 1024) } });
    expect(proxy(upload).status).toBe(200);
    expect(proxy(request("/api/users/login", { method: "POST" })).status).toBe(200);
  });

  it("does not touch GET requests", () => {
    expect(proxy(request("/zahtev")).status).toBe(200);
  });
});
