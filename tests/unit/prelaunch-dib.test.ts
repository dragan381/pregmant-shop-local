import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetServerEnvCache } from "@/lib/env";

/**
 * ADR-008.4 defence in depth (Phase 7b): every entry point that proxy.ts guards repeats the
 * pre-launch check itself, so a proxy bypass (CVE-2025-29927) still finds nothing open. Each one is
 * called here directly, without the proxy, on a closed preview.
 */

const USER = "pregled";
const PASSWORD = "fake-prelaunch-password-16"; // gitleaks:allow (test value)
const AUTHORIZED = `Basic ${Buffer.from(`${USER}:${PASSWORD}`).toString("base64")}`;

let currentHeaders = new Headers();

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: vi.fn(async () => currentHeaders) }));
vi.mock("next/font/google", () => ({ Roboto: () => ({ variable: "font-roboto" }) }));
vi.mock("@payload-config", () => ({ default: {} }));
vi.mock("@payloadcms/next/css", () => ({}));
vi.mock("@payloadcms/next/routes", () => {
  const handler = () => async () => new Response("payload");
  return {
    REST_GET: handler,
    REST_POST: handler,
    REST_DELETE: handler,
    REST_PATCH: handler,
    REST_PUT: handler,
    REST_OPTIONS: handler,
  };
});
vi.mock("@payloadcms/next/layouts", () => ({
  RootLayout: () => null,
  handleServerFunctions: vi.fn(),
}));
vi.mock("@/app/(payload)/admin/importMap.js", () => ({ importMap: {} }));
vi.mock("@/app/(payload)/custom.css", () => ({}));

const payloadRoutes = await import("@/app/(payload)/api/[...slug]/route");
const cartCheck = await import("@/app/(site)/zahtev/provera/route");
const { submitOrder } = await import("@/services/orderService");
const { default: SiteLayout } = await import("@/app/(site)/layout");
const { default: PayloadLayout } = await import("@/app/(payload)/layout");

function closePreview() {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("APP_ENV", "preview");
  vi.stubEnv("SITE_URL", "https://pregled.example.test");
  vi.stubEnv("DATABASE_URI", "postgres://fake@localhost:5432/fake");
  vi.stubEnv("PAYLOAD_SECRET", "fake-payload-secret-at-least-32-characters"); // gitleaks:allow (test value)
  vi.stubEnv("IP_HASH_SECRET", "fake-ip-hash-secret-at-least-32-characters"); // gitleaks:allow (test value)
  vi.stubEnv("TRUSTED_IP_HEADER", "x-forwarded-for");
  vi.stubEnv("S3_BUCKET", "fake-bucket");
  vi.stubEnv("S3_ENDPOINT", "https://s3.example.test");
  vi.stubEnv("S3_REGION", "auto");
  vi.stubEnv("S3_ACCESS_KEY_ID", "fake-key-id");
  vi.stubEnv("S3_SECRET_ACCESS_KEY", "fake-secret-key"); // gitleaks:allow (test value)
  vi.stubEnv("PRELAUNCH_USER", USER);
  vi.stubEnv("PRELAUNCH_PASSWORD", PASSWORD);
  resetServerEnvCache();
}

function get(path: string, authorization?: string): Request {
  return new Request(new URL(path, "https://pregled.example.test"), {
    headers: authorization ? { authorization } : {},
  });
}

const NOT_FOUND = { digest: expect.stringMatching(/404/) };

beforeEach(() => {
  closePreview();
  currentHeaders = new Headers();
});

afterEach(() => {
  vi.unstubAllEnvs();
  resetServerEnvCache();
});

describe("Payload REST routes", () => {
  it("answers 401 to every method without credentials", async () => {
    const handlers = [payloadRoutes.GET, payloadRoutes.POST, payloadRoutes.PATCH, payloadRoutes.PUT, payloadRoutes.DELETE, payloadRoutes.OPTIONS];
    for (const handler of handlers) {
      const response = await handler(get("/api/products"), { params: Promise.resolve({ slug: ["products"] }) });
      expect(response.status).toBe(401);
      expect(await response.text()).toBe("Sajt je u pripremi.");
    }
  });

  it("answers 404 to the first-user registration even with the credentials", async () => {
    for (const path of ["/api/users/first-register", "/api/Users/First-Register"]) {
      const response = await payloadRoutes.POST(get(path, AUTHORIZED), { params: Promise.resolve({ slug: ["users", "first-register"] }) });
      expect(response.status, path).toBe(404);
    }
  });

  it("hands the request to Payload with the credentials", async () => {
    const response = await payloadRoutes.GET(get("/api/products", AUTHORIZED), { params: Promise.resolve({ slug: ["products"] }) });
    expect(await response.text()).toBe("payload");
  });
});

describe("cart check /zahtev/provera", () => {
  it("answers 401 without credentials", async () => {
    expect((await cartCheck.GET(get("/zahtev/provera?ids=1"))).status).toBe(401);
  });

  it("answers with the credentials", async () => {
    expect((await cartCheck.GET(get("/zahtev/provera?ids=", AUTHORIZED))).status).toBe(200);
  });
});

describe("order Server Action", () => {
  it("refuses without credentials, before reading the input", async () => {
    expect(await submitOrder({ website: "" })).toEqual({ ok: false, code: "server_error" });
  });

  it("reaches validation with the credentials", async () => {
    currentHeaders = new Headers({ authorization: AUTHORIZED });
    expect(await submitOrder("nonsense")).toMatchObject({ ok: false, code: "validation" });
  });
});

describe("root layouts", () => {
  it("the shop layout gives 404 without credentials", async () => {
    await expect(SiteLayout({ children: null })).rejects.toMatchObject(NOT_FOUND);
  });

  it("the admin Server Function refuses without credentials (review MINOR 5)", async () => {
    currentHeaders = new Headers({ authorization: AUTHORIZED });
    const element = (await PayloadLayout({ children: null })) as { props: { serverFunction: (args: never) => Promise<unknown> } };
    currentHeaders = new Headers();
    await expect(element.props.serverFunction({} as never)).rejects.toThrow("Forbidden");
  });

  it("the admin layout gives 404 without credentials and renders with them", async () => {
    await expect(PayloadLayout({ children: null })).rejects.toMatchObject(NOT_FOUND);
    currentHeaders = new Headers({ authorization: AUTHORIZED });
    await expect(PayloadLayout({ children: null })).resolves.toBeTruthy();
  });
});
