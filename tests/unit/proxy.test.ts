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

describe("pre-launch protection (FR-105, FR-142, US-019; Phase 7b)", () => {
  const USER = "pregled";
  const PASSWORD = "fake-prelaunch-password-16"; // gitleaks:allow (test value)
  const basic = (user: string, password: string) =>
    `Basic ${Buffer.from(`${user}:${password}`, "utf8").toString("base64")}`;
  const authorized = { authorization: basic(USER, PASSWORD) };

  function closeEnvironment(appEnv: string, extra: Record<string, string> = {}) {
    vi.stubEnv("APP_ENV", appEnv);
    vi.stubEnv("SITE_URL", "https://pregled.example.test");
    vi.stubEnv("DATABASE_URI", "postgres://fake@localhost:5432/fake");
    vi.stubEnv("PAYLOAD_SECRET", "fake-payload-secret-at-least-32-characters"); // gitleaks:allow (test value)
    vi.stubEnv("IP_HASH_SECRET", "fake-ip-hash-secret-at-least-32-characters"); // gitleaks:allow (test value)
    vi.stubEnv("S3_BUCKET", "fake-bucket");
    vi.stubEnv("S3_ENDPOINT", "https://s3.example.test");
    vi.stubEnv("S3_REGION", "auto");
    vi.stubEnv("S3_ACCESS_KEY_ID", "fake-key-id");
    vi.stubEnv("S3_SECRET_ACCESS_KEY", "fake-secret-key"); // gitleaks:allow (test value)
    vi.stubEnv("PRELAUNCH_USER", USER);
    vi.stubEnv("PRELAUNCH_PASSWORD", PASSWORD);
    for (const [name, value] of Object.entries(extra)) vi.stubEnv(name, value);
    resetServerEnvCache();
  }

  it("is off on a local run: no challenge, no robots header", () => {
    const response = proxy(request("/"));
    expect(response.status).toBe(200);
    expect(response.headers.get("x-robots-tag")).toBeNull();
  });

  it("answers an anonymous page request with 401, a Basic challenge, the notice and every header", async () => {
    closeEnvironment("preview");
    const response = proxy(request("/"));
    expect(response.status).toBe(401);
    expect(response.headers.get("www-authenticate")).toMatch(/^Basic realm="PREGMAT"/);
    expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    expect(response.headers.get("content-security-policy")).toContain("default-src 'self'");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(await response.text()).toBe("Sajt je u pripremi.");
  });

  it("refuses wrong credentials", () => {
    closeEnvironment("preview");
    expect(proxy(request("/", { headers: { authorization: basic(USER, "wrong-password-xxxxxxx") } })).status).toBe(401);
  });

  it("passes the right credentials through, with the robots header", () => {
    closeEnvironment("preview");
    const response = proxy(request("/kategorije/cement?sort=cena-rastuce", { headers: authorized }));
    expect(response.status).toBe(200);
    expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });

  it("protects files, the admin, the API, the sitemap and Server Action posts", () => {
    closeEnvironment("preview");
    const paths = [
      "/_next/static/chunks/app.js",
      "/images/logo.png",
      "/api/media/file/photo.webp",
      "/admin",
      "/admin/login",
      "/api/products",
      "/api/users/login",
      "/sitemap.xml",
      "/zahtev/provera?ids=1",
    ];
    for (const path of paths) expect(proxy(request(path)).status, path).toBe(401);
    expect(proxy(actionPost("/zahtev", 1_000)).status).toBe(401);
    expect(proxy(request("/api/orders", { method: "POST", headers: { "content-length": "2" } })).status).toBe(401);
  });

  it("lets /robots.txt and /health through without credentials, still with the robots header", () => {
    closeEnvironment("preview");
    for (const path of ["/robots.txt", "/health"]) {
      const response = proxy(request(path));
      expect(response.status, path).toBe(200);
      expect(response.headers.get("x-robots-tag"), path).toBe("noindex, nofollow");
    }
    expect(proxy(request("/health", { method: "POST", headers: { "content-length": "0" } })).status).toBe(401);
  });

  it("answers 404 for the first-user screens, even with the credentials", () => {
    closeEnvironment("preview");
    expect(proxy(request("/admin/create-first-user", { headers: authorized })).status).toBe(404);
    expect(proxy(request("/admin/create-first-user")).status).toBe(404);
    expect(proxy(request("/api/users/first-register", { method: "POST", headers: authorized })).status).toBe(404);
  });

  it("refuses cased, encoded and doubled-slash variants of the first-user paths (review MAJOR 1)", () => {
    closeEnvironment("preview");
    for (const path of ["/admin/Create-First-User", "/admin/create%2Dfirst-user", "/admin//create-first-user", "/API/users/first-register"]) {
      expect(proxy(request(path, { headers: authorized })).status, path).toBe(404);
    }
    expect(proxy(request("/api/users/FIRST-REGISTER/", { method: "POST", headers: authorized })).status).toBe(404);
  });

  it("refuses HEAD and OPTIONS without credentials, but lets HEAD /health through", () => {
    closeEnvironment("preview");
    expect(proxy(request("/", { method: "HEAD" })).status).toBe(401);
    expect(proxy(request("/api/products", { method: "OPTIONS" })).status).toBe(401);
    expect(proxy(request("/health", { method: "HEAD" })).status).toBe(200);
  });

  it("does not exempt look-alikes of the exempt paths", () => {
    closeEnvironment("preview");
    for (const path of ["/health/", "/Health", "/robots.txt/", "/%68ealth", "/health.json"]) {
      expect(proxy(request(path)).status, path).toBe(401);
    }
  });

  it("keeps the preview closed even with PRELAUNCH_PROTECTION=off", () => {
    closeEnvironment("preview", { PRELAUNCH_PROTECTION: "off" });
    expect(proxy(request("/")).status).toBe(401);
  });

  it("opens production only with PRELAUNCH_PROTECTION=off exactly", () => {
    closeEnvironment("production");
    expect(proxy(request("/")).status).toBe(401);
    closeEnvironment("production", { PRELAUNCH_PROTECTION: "off" });
    const open = proxy(request("/"));
    expect(open.status).toBe(200);
    expect(open.headers.get("x-robots-tag")).toBeNull();
  });

  it("lets nobody in when the credentials are not configured", () => {
    closeEnvironment("production", { PRELAUNCH_USER: "", PRELAUNCH_PASSWORD: "" });
    expect(proxy(request("/", { headers: authorized })).status).toBe(401);
    expect(proxy(request("/health")).status).toBe(200);
  });

  it("still applies the body limit after the credentials", () => {
    closeEnvironment("preview");
    const big = request("/zahtev", {
      method: "POST",
      headers: { ...authorized, "next-action": "abc", "content-length": String(200 * 1024) },
    });
    expect(proxy(big).status).toBe(413);
  });
});
