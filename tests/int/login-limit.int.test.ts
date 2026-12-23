import type { Payload } from "payload";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { resetServerEnvCache } from "../../lib/env";
import { FORGOT_PASSWORD_LIMIT, LOGIN_LIMIT } from "../../cms/hooks/loginLimit";
import { FORGOT_PASSWORD_LIMITED, LOGIN_LIMITED } from "../../cms/hooks/messages";
import { createStaff, getTestPayload, resetDatabase, TEST_PASSWORD, type SessionUser } from "./helpers";
import { rest } from "./rest";

// Phase 7.3: per-client limits on login and "Zaboravljena lozinka" (NFR-042, NFR-050, ADR-008.10).

// The edge's own header, as on the host; X-Forwarded-For is then just a header a client can forge.
process.env.TRUSTED_IP_HEADER = "x-real-ip";
resetServerEnvCache();

let payload: Payload;
let editor: SessionUser;

const login = (headers: Record<string, string>, email = "nepoznat@test.pregmat.local", password = "pogresna-lozinka-1") => // gitleaks:allow (test-only value)
  rest("POST", "/api/users/login", { headers, json: { email, password } });

async function useUpLimit(headers: Record<string, string>) {
  for (let attempt = 1; attempt <= LOGIN_LIMIT.max; attempt += 1) {
    const response = await login(headers);
    expect(response.status, `attempt ${attempt}`).toBe(401);
  }
}

afterAll(async () => {
  resetServerEnvCache();
  await payload.destroy();
});

beforeAll(async () => {
  payload = await getTestPayload();
  await resetDatabase(payload);
  ({ editor } = await createStaff(payload));
});

beforeEach(async () => {
  await payload.delete({ collection: "login_attempts", where: { id: { exists: true } }, overrideAccess: true });
});

describe("login limit (NFR-042)", () => {
  it("refuses the 21st attempt in 10 minutes with 429 and the Serbian message", async () => {
    await useUpLimit({ "x-real-ip": "203.0.113.10" });
    const response = await login({ "x-real-ip": "203.0.113.10" });
    expect(response.status).toBe(429);
    expect(((await response.json()) as { errors: { message: string }[] }).errors[0]!.message).toBe(LOGIN_LIMITED);
  });

  it("refuses even the right password once the limit is reached", async () => {
    await useUpLimit({ "x-real-ip": "203.0.113.11" });
    const response = await login({ "x-real-ip": "203.0.113.11" }, editor.email, TEST_PASSWORD);
    expect(response.status).toBe(429);
  });

  it("lets another address log in", async () => {
    await useUpLimit({ "x-real-ip": "203.0.113.12" });
    const response = await login({ "x-real-ip": "198.51.100.20" }, editor.email, TEST_PASSWORD);
    expect(response.status).toBe(200);
  });

  it("is not fooled by a forged X-Forwarded-For (NFR-050)", async () => {
    await useUpLimit({ "x-real-ip": "203.0.113.13", "x-forwarded-for": "10.0.0.1" });
    const response = await login({ "x-real-ip": "203.0.113.13", "x-forwarded-for": "10.9.9.9, 192.0.2.77" });
    expect(response.status).toBe(429);
  });

  it("counts two addresses of one IPv6 /64 together (ADR-008.10)", async () => {
    for (let attempt = 1; attempt <= LOGIN_LIMIT.max; attempt += 1) {
      await login({ "x-real-ip": attempt % 2 === 0 ? "2001:db8:1:2::1" : "2001:db8:1:2:ffff::9" });
    }
    expect((await login({ "x-real-ip": "2001:db8:1:2::abcd" })).status).toBe(429);
    expect((await login({ "x-real-ip": "2001:db8:1:3::1" })).status).toBe(401);
  });

  it("adds no rows for attempts refused at the limit (review MAJOR 2)", async () => {
    for (let attempt = 1; attempt <= 50; attempt += 1) await login({ "x-real-ip": "203.0.113.17" });
    expect((await payload.count({ collection: "login_attempts", overrideAccess: true })).totalDocs).toBe(LOGIN_LIMIT.max);
  });

  it("stores only a hash of the address", async () => {
    await login({ "x-real-ip": "203.0.113.14" });
    const { docs } = await payload.find({ collection: "login_attempts", overrideAccess: true });
    expect(docs).toHaveLength(1);
    expect(docs[0]!.ipHash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(docs[0])).not.toContain("203.0.113.14");
  });

  it("forgets attempts older than 10 minutes and deletes rows older than 30 days (NFR-014)", async () => {
    await useUpLimit({ "x-real-ip": "203.0.113.15" });
    const { docs } = await payload.find({ collection: "login_attempts", limit: 0, pagination: false, overrideAccess: true });
    const elevenMinutesAgo = new Date(Date.now() - 11 * 60 * 1000).toISOString();
    const old = new Date(Date.now() - LOGIN_LIMIT.retentionMs - 60_000).toISOString();
    for (const [index, doc] of docs.entries()) {
      await payload.update({
        collection: "login_attempts",
        id: doc.id,
        data: { createdAt: index === 0 ? old : elevenMinutesAgo },
        overrideAccess: true,
      });
    }

    expect((await login({ "x-real-ip": "203.0.113.15" })).status).toBe(401);
    const remaining = await payload.find({ collection: "login_attempts", pagination: false, overrideAccess: true });
    expect(remaining.docs.some((doc) => doc.id === docs[0]!.id)).toBe(false);
    expect(remaining.totalDocs).toBe(LOGIN_LIMIT.max);
  });

  it("does not limit Local API logins (server code, no client)", async () => {
    for (let attempt = 0; attempt <= LOGIN_LIMIT.max; attempt += 1) {
      await payload.login({ collection: "users", data: { email: editor.email, password: TEST_PASSWORD } });
    }
    expect((await payload.count({ collection: "login_attempts", overrideAccess: true })).totalDocs).toBe(0);
  });

  it("limits 'Zaboravljena lozinka' to 5 an hour, apart from the login count (review MAJOR 3)", async () => {
    const forgot = (ip: string) => rest("POST", "/api/users/forgot-password", { headers: { "x-real-ip": ip }, json: { email: editor.email } });
    for (let attempt = 1; attempt <= FORGOT_PASSWORD_LIMIT.max; attempt += 1) {
      expect((await forgot("203.0.113.18")).status, `request ${attempt}`).toBe(200);
    }
    const refused = await forgot("203.0.113.18");
    expect(refused.status).toBe(429);
    expect(((await refused.json()) as { errors: { message: string }[] }).errors[0]!.message).toBe(FORGOT_PASSWORD_LIMITED);
    // Another client may still ask, and the same client may still log in.
    expect((await forgot("198.51.100.30")).status).toBe(200);
    expect((await login({ "x-real-ip": "203.0.113.18" }, editor.email, TEST_PASSWORD)).status).toBe(200);
  });

  it("gives the same answer for an unknown email and a wrong password (NFR-046)", async () => {
    const unknown = await login({ "x-real-ip": "203.0.113.16" });
    const wrong = await login({ "x-real-ip": "203.0.113.16" }, editor.email, "pogresna-lozinka-1");
    expect(unknown.status).toBe(401);
    expect(wrong.status).toBe(unknown.status);
    expect(await wrong.json()).toEqual(await unknown.json());
  });
});
