import type { Payload, RequiredDataFromCollectionSlug } from "payload";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createCategory, createStaff, getTestPayload, resetDatabase, TEST_PASSWORD, type SessionUser } from "./helpers";
import { jwt, rest, tokenFor } from "./rest";

// Phase 7.3: error responses leak nothing (NFR-046), `debug: false` (ADR-008).

let payload: Payload;
let editor: SessionUser;
let token: string;
let categoryId: number;

/**
 * Stack frames ("    at fn (file:line)"), source paths, SQL and driver details. A literal "at "
 * would also match Serbian words such as "format ", so frames are matched by their shape.
 */
const LEAKS: [string, RegExp][] = [
  ["stack frame", /\bat\s+(?:async\s+)?[\w$.<>[\]]+\s+\(|\bat\s+(?:file:|node:|[A-Za-z]:[\\/]|\/)/],
  ["stack property", /"stack"\s*:/],
  ["source path", /\.(?:ts|js|mjs|cjs)(?::\d+|\b)/],
  ["node_modules", /node_modules/],
  ["SQL", /\b(?:SELECT|INSERT|UPDATE|DELETE)\b.*\b(?:FROM|INTO|SET|WHERE)\b/i],
  ["database driver", /drizzle|postgres|pg_|syntax for type|relation "/i],
];

const ids = Array.from({ length: 5_000 }, (_, index) => index + 1).join(",");

/**
 * Requests built to fail: bad input, unknown routes, refused writes, bad bodies. Some of them Payload
 * answers gracefully (an empty list with 200); those still must not leak anything, and at least 10
 * cases must end in an error status.
 */
const FORCED_ERRORS: { name: string; send: () => Promise<Response> }[] = [
  { name: "bad id", send: () => rest("GET", "/api/products/nije-broj") },
  { name: "missing product", send: () => rest("PATCH", "/api/products/999999", { headers: jwt(token), json: { name: "x" } }) },
  { name: "unknown collection", send: () => rest("GET", "/api/nepostojeca") },
  { name: "bad where operator", send: () => rest("GET", "/api/products?where[price][nepostoji]=1") },
  { name: "where on an unknown field", send: () => rest("GET", "/api/products?where[tajna][equals]=1") },
  { name: "database type error (failing loader)", send: () => rest("GET", "/api/products?where[createdAt][equals]=nije-datum") },
  { name: "number overflow", send: () => rest("GET", "/api/products?where[price][equals]=1e999") },
  { name: "oversize id list", send: () => rest("GET", `/api/products?where[id][in]=${ids}`, { headers: jwt(token) }) },
  { name: "unknown sort and silly depth", send: () => rest("GET", "/api/products?sort=tajna&depth=999&limit=-5") },
  {
    name: "malformed login body",
    send: () => rest("POST", "/api/users/login", { headers: { "content-type": "application/json" }, body: "{email:" }),
  },
  {
    name: "upload error",
    send: () => {
      const form = new FormData();
      form.append("file", new Blob([Buffer.from("<html>nije slika</html>")], { type: "image/jpeg" }), "slika.jpg");
      return rest("POST", "/api/media", { headers: jwt(token), body: form });
    },
  },
  { name: "unknown global", send: () => rest("GET", "/api/globals/nepostojeci") },
  { name: "Editor creates an account", send: () => rest("POST", "/api/users", { headers: jwt(token), json: { email: "x@test.pregmat.local", password: "lozinka-duga-12" } }) }, // gitleaks:allow (test-only value)
  { name: "category delete refused (409)", send: () => rest("DELETE", `/api/categories/${categoryId}`, { headers: jwt(token) }) },
  { name: "PUT without an id", send: () => rest("PUT", "/api/products", { headers: jwt(token), json: {} }) },
  {
    name: "validation error",
    send: () => rest("POST", "/api/products", { headers: jwt(token), json: { sku: "", price: "mnogo" } }),
  },
];

afterAll(async () => {
  await payload.destroy();
});

beforeAll(async () => {
  payload = await getTestPayload();
  await resetDatabase(payload);
  ({ editor } = await createStaff(payload));
  categoryId = (await createCategory(payload, "Alat", "alat")).id;
  await payload.create({
    collection: "products",
    data: { sku: "ERR-001", name: "Čekić", category: categoryId, price: 900, unit: "kom" } as RequiredDataFromCollectionSlug<"products">,
    overrideAccess: true,
  });
  token = await tokenFor(payload, editor.email, TEST_PASSWORD);
});

describe("forced errors show no internals (NFR-046)", () => {
  const statuses: number[] = [];

  it.each(FORCED_ERRORS)("$name", async ({ send }) => {
    const response = await send();
    const body = await response.text();
    statuses.push(response.status);
    for (const [leak, pattern] of LEAKS) expect(body, `${leak} in: ${body}`).not.toMatch(pattern);
  });

  it("runs with Payload's debug mode off, which keeps stacks out of responses", () => {
    expect(payload.config.debug).toBe(false);
  });

  it("ends at least 10 of them in an error status", () => {
    expect(statuses.filter((status) => status >= 400).length, statuses.join(", ")).toBeGreaterThanOrEqual(10);
  });
});
