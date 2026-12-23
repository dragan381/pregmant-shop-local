import type { Payload, RequiredDataFromCollectionSlug } from "payload";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createCategory, createStaff, getTestPayload, resetDatabase, TEST_PASSWORD, type SessionUser } from "./helpers";
import { rest, siteOrigin } from "./rest";

// Phase 7.3: session cookie and CSRF (NFR-039, spike S9).

let payload: Payload;
let editor: SessionUser;
let productId: number;
let sessionCookie: string;
let setCookie: string;

afterAll(async () => {
  await payload.destroy();
});

beforeAll(async () => {
  payload = await getTestPayload();
  await resetDatabase(payload);
  ({ editor } = await createStaff(payload));
  const category = await createCategory(payload, "Alat", "alat");
  productId = (
    await payload.create({
      collection: "products",
      data: { sku: "CSRF-001", name: "Čekić 500 g", category: category.id, price: 900, unit: "kom" } as RequiredDataFromCollectionSlug<"products">,
      overrideAccess: true,
    })
  ).id;

  const response = await rest("POST", "/api/users/login", {
    headers: { "x-forwarded-for": "198.51.100.10" },
    json: { email: editor.email, password: TEST_PASSWORD },
  });
  expect(response.status).toBe(200);
  setCookie = response.headers.get("set-cookie") ?? "";
  sessionCookie = /payload-token=[^;]+/.exec(setCookie)?.[0] ?? "";
  expect(sessionCookie).not.toBe("");
});

const patchName = (origin: string, name: string) =>
  rest("PATCH", `/api/products/${productId}`, {
    headers: { cookie: sessionCookie, origin },
    json: { name },
  });

describe("admin session cookie (NFR-039)", () => {
  it("is HttpOnly and SameSite=Lax", () => {
    expect(setCookie).toMatch(/HttpOnly/i);
    expect(setCookie).toMatch(/SameSite=Lax/i);
  });

  it("is Secure exactly when the site runs on HTTPS", async () => {
    const https = (await siteOrigin()).startsWith("https://");
    expect(/;\s*Secure/i.test(setCookie)).toBe(https);
  });
});

describe("CSRF (NFR-039)", () => {
  it("accepts the cookie from the site's own origin", async () => {
    const response = await patchName(await siteOrigin(), "Čekić 500 g (izmena)");
    expect(response.status).toBe(200);
  });

  it("ignores the cookie when the request comes from a foreign origin and changes nothing", async () => {
    const before = await payload.findByID({ collection: "products", id: productId, overrideAccess: true });
    const response = await patchName("https://evil.example", "Preuzeto");
    // Payload drops the cookie instead of naming CSRF, so the request is anonymous and refused.
    expect([401, 403]).toContain(response.status);
    const after = await payload.findByID({ collection: "products", id: productId, overrideAccess: true });
    expect(after.name).toBe(before.name);
    expect(after.name).not.toBe("Preuzeto");
  });

  it("ignores the cookie without an Origin when the browser marks the request cross-site", async () => {
    const response = await rest("PATCH", `/api/products/${productId}`, {
      headers: { cookie: sessionCookie, "sec-fetch-site": "cross-site" },
      json: { name: "Preuzeto" },
    });
    expect([401, 403]).toContain(response.status);
  });
});
