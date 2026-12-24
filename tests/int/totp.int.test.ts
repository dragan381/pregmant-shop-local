import type { Payload } from "payload";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { disableTotp, enrollTotp, readTotpSecret, WRONG_CODE_LIMIT } from "../../cms/auth/secondFactor";
import {
  TOTP_CODE_FORMAT,
  TOTP_CODE_USED,
  TOTP_LOCKED,
  TOTP_NOT_ENROLLED,
  TOTP_SECRET_UNREADABLE,
  TOTP_SESSION_EXPIRED,
  TOTP_WRONG_CODE,
} from "../../cms/hooks/messages";
import { resetServerEnvCache } from "../../lib/env";
import { SECOND_FACTOR_COOKIE } from "../../lib/security/secondFactorCookie";
import { totpCode, totpStep } from "../../lib/security/totp";
import { createStaff, getTestPayload, resetDatabase, TEST_PASSWORD, type SessionUser } from "./helpers";
import { jwt, rest, siteOrigin, tokenFor } from "./rest";

// Phase 7.4: the Administrator's second factor (NFR-055, ADR-008.9), through the REST API in-process.

process.env.TRUSTED_IP_HEADER = "x-real-ip";
resetServerEnvCache();

let payload: Payload;
let admin: SessionUser;
let editor: SessionUser;
let adminSecret: string;

/** A different client address per call site, so the per-client limit (20 in 10 minutes) never interferes. */
let client = 0;
const nextIp = () => `203.0.113.${(client += 1) % 250}`;

const verify = (token: string, code: unknown, extra: Record<string, string> = {}) =>
  rest("POST", "/api/users/totp/verify", { headers: { ...jwt(token), "x-real-ip": nextIp(), ...extra }, json: { code } });

/** The `pregmat-2fa=…` pair from a verify response, ready for a `Cookie` header. */
function secondFactorCookie(response: Response): string {
  const header = response.headers.get("set-cookie") ?? "";
  const pair = header.split(";")[0] ?? "";
  expect(pair.startsWith(`${SECOND_FACTOR_COOKIE}=`)).toBe(true);
  return pair;
}

/** Status and account ids of `GET /api/users`: an unconfirmed session sees only its own account. */
async function listUsers(headers: Record<string, string>): Promise<{ status: number; ids: (number | string)[] }> {
  const response = await rest("GET", "/api/users", { headers });
  const body = (await response.json()) as { docs?: { id: number | string }[] };
  return { status: response.status, ids: (body.docs ?? []).map((doc) => doc.id) };
}

const message = async (response: Response) => ((await response.json()) as { message?: string }).message;

/** A six-digit code that matches none of the steps the check accepts right now. */
function wrongCode(secret: string): string {
  const now = Date.now();
  const valid = new Set([-1, 0, 1, 2].map((offset) => totpCode(secret, now + offset * 30_000)));
  for (let candidate = 0; ; candidate += 1) {
    const code = String(candidate).padStart(6, "0");
    if (!valid.has(code)) return code;
  }
}

/**
 * A code the check has not seen yet (each step is accepted once). The check accepts the previous,
 * current and next step, so three fresh codes exist at any moment; it waits only when all are used.
 */
async function freshCode(secret: string, used: Set<number>): Promise<string> {
  for (;;) {
    const now = Date.now();
    // Not the previous step within 2 s of its end: it could expire before the request arrives.
    const offsets = now % 30_000 > 28_000 ? [0, 1] : [0, 1, -1];
    for (const offset of offsets) {
      const at = now + offset * 30_000;
      const step = totpStep(at);
      if (!used.has(step)) {
        // An accepted step also retires the two before it (RFC 6238 §5.2), as the server does.
        for (const retired of [step, step - 1, step - 2]) used.add(retired);
        return totpCode(secret, at);
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
}

const usedAdminSteps = new Set<number>();

afterAll(async () => {
  resetServerEnvCache();
  await payload.destroy();
});

beforeAll(async () => {
  payload = await getTestPayload();
  await resetDatabase(payload);
  ({ admin, editor } = await createStaff(payload));
  adminSecret = (await enrollTotp(payload, admin.id)).secret;
});

beforeEach(async () => {
  await payload.delete({ collection: "login_attempts", where: { id: { exists: true } }, overrideAccess: true });
});

describe("Administrator second factor (NFR-055)", () => {
  it("refuses an Administrator session without a valid code", async () => {
    const token = await tokenFor(payload, admin.email, TEST_PASSWORD);
    expect(await listUsers(jwt(token))).toEqual({ status: 200, ids: [admin.id] });
    expect((await rest("POST", "/api/users", { headers: jwt(token), json: { email: "x@test.pregmat.local", password: TEST_PASSWORD } })).status).toBe(403);
    expect((await rest("GET", "/api/globals/notifications", { headers: jwt(token) })).status).toBe(403);
    const patch = await rest("POST", "/api/globals/siteSettings", { headers: jwt(token), json: { phone: "011 000 0000" } });
    expect(patch.status).toBe(403);
    // Its own account stays readable, so the admin can show "Potvrda prijave".
    const me = (await (await rest("GET", "/api/users/me", { headers: jwt(token) })).json()) as { user: { email: string } | null };
    expect(me.user?.email).toBe(admin.email);
    // A forged or foreign cookie does not help.
    const forged = { ...jwt(token), cookie: `${SECOND_FACTOR_COOKIE}=9999999999999.${"A".repeat(43)}` };
    expect(await listUsers(forged)).toEqual({ status: 200, ids: [admin.id] });
  });

  it("restores the Administrator's rights for that session after a correct code", async () => {
    const token = await tokenFor(payload, admin.email, TEST_PASSWORD);
    const response = await verify(token, await freshCode(adminSecret, usedAdminSteps));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(response.headers.get("set-cookie")).toMatch(/HttpOnly; SameSite=Lax/);
    const cookie = secondFactorCookie(response);

    const users = await listUsers({ ...jwt(token), cookie });
    expect(users.ids).toEqual(expect.arrayContaining([admin.id, editor.id]));

    // The marker belongs to that login session only: a new login needs a new code.
    const second = await tokenFor(payload, admin.email, TEST_PASSWORD);
    expect(await listUsers({ ...jwt(second), cookie })).toEqual({ status: 200, ids: [admin.id] });
  });

  it("accepts a code only once", async () => {
    const code = await freshCode(adminSecret, usedAdminSteps);
    const first = await verify(await tokenFor(payload, admin.email, TEST_PASSWORD), code);
    expect(first.status).toBe(200);
    const again = await verify(await tokenFor(payload, admin.email, TEST_PASSWORD), code);
    expect(again.status).toBe(400);
    expect(await message(again)).toBe(TOTP_CODE_USED);
  });

  it("locks the code check for 10 minutes after 5 wrong codes", async () => {
    const token = await tokenFor(payload, admin.email, TEST_PASSWORD);
    for (let attempt = 1; attempt < WRONG_CODE_LIMIT.max; attempt += 1) {
      const response = await verify(token, wrongCode(adminSecret));
      expect(response.status, `attempt ${attempt}`).toBe(400);
      expect(await message(response)).toBe(TOTP_WRONG_CODE);
    }
    const fifth = await verify(token, wrongCode(adminSecret));
    expect(fifth.status).toBe(429);
    expect(await message(fifth)).toBe(TOTP_LOCKED);

    // Locked: even the right code, from another address, is refused.
    const locked = await verify(token, totpCode(adminSecret, Date.now()));
    expect(locked.status).toBe(429);
    expect(await message(locked)).toBe(TOTP_LOCKED);

    // 10 minutes later (the lock row aged in the database) the right code works again.
    const { docs } = await payload.find({ collection: "login_attempts", overrideAccess: true, limit: 100 });
    for (const doc of docs) {
      await payload.db.updateOne({
        collection: "login_attempts",
        id: doc.id,
        data: { createdAt: new Date(Date.now() - WRONG_CODE_LIMIT.lockMs - 1000).toISOString() },
        returning: false,
      });
    }
    const after = await verify(token, await freshCode(adminSecret, usedAdminSteps));
    expect(after.status).toBe(200);
  });

  it("lets at most 4 of 8 parallel wrong codes through before the lock (review MAJOR 1)", async () => {
    const token = await tokenFor(payload, admin.email, TEST_PASSWORD);
    const responses = await Promise.all(Array.from({ length: 8 }, () => verify(token, wrongCode(adminSecret))));
    const statuses = responses.map((response) => response.status);
    expect(statuses.filter((status) => status === 400).length).toBeLessThanOrEqual(WRONG_CODE_LIMIT.max - 1);
    expect(statuses.every((status) => status === 400 || status === 429)).toBe(true);
    expect((await verify(token, totpCode(adminSecret, Date.now()))).status).toBe(429);
  });

  it("does not count input that is not six digits as a wrong code", async () => {
    const token = await tokenFor(payload, admin.email, TEST_PASSWORD);
    for (const bad of ["", "12ab56", "1234", null]) {
      const response = await verify(token, bad);
      expect(response.status).toBe(400);
      expect(await message(response)).toBe(TOTP_CODE_FORMAT);
    }
    for (let attempt = 0; attempt < 3; attempt += 1) await verify(token, "12345");
    expect((await verify(token, await freshCode(adminSecret, usedAdminSteps))).status).toBe(200);
  });

  it("refuses an older code once a later one was accepted (RFC 6238 §5.2)", async () => {
    const now = Date.now();
    // The previous step is safe to use only well inside the current one.
    if (now % 30_000 > 25_000) await new Promise((resolve) => setTimeout(resolve, 30_000 - (now % 30_000) + 500));
    const later = totpCode(adminSecret, Date.now() + 30_000);
    const earlier = totpCode(adminSecret, Date.now());
    const accepted = await verify(await tokenFor(payload, admin.email, TEST_PASSWORD), later);
    expect(accepted.status).toBe(200);
    const older = await verify(await tokenFor(payload, admin.email, TEST_PASSWORD), earlier);
    if (earlier !== later) {
      expect(older.status).toBe(400);
      expect(await message(older)).toBe(TOTP_CODE_USED);
    }
    const step = totpStep(Date.now());
    for (const retired of [step + 1, step, step - 1]) usedAdminSteps.add(retired);
  });

  it("keeps Payload's document locks and page versions from an unconfirmed session (review MAJOR 2, MINOR 3)", async () => {
    const token = await tokenFor(payload, admin.email, TEST_PASSWORD);
    expect((await rest("GET", "/api/pages/versions", { headers: jwt(token) })).status).toBe(403);
    expect((await rest("GET", "/api/payload-locked-documents", { headers: jwt(token) })).status).toBe(403);
    const lock = await rest("POST", "/api/payload-locked-documents", {
      headers: jwt(token),
      json: { document: { relationTo: "pages", value: 1 }, globalSlug: null, user: { relationTo: "users", value: admin.id } },
    });
    expect(lock.status).toBe(403);
    const editorToken = await tokenFor(payload, editor.email, TEST_PASSWORD);
    expect((await rest("GET", "/api/pages/versions", { headers: jwt(editorToken) })).status).toBe(200);
    expect((await rest("GET", "/api/payload-locked-documents", { headers: jwt(editorToken) })).status).toBe(200);
  });

  it("refuses an Administrator who has no second factor set up", async () => {
    const other = await payload.create({
      collection: "users",
      data: { email: "drugi-admin@test.pregmat.local", password: TEST_PASSWORD, role: "admin" },
      overrideAccess: true,
    });
    const token = await tokenFor(payload, other.email, TEST_PASSWORD);
    expect(await listUsers(jwt(token))).toEqual({ status: 200, ids: [other.id] });
    expect((await rest("GET", "/api/globals/notifications", { headers: jwt(token) })).status).toBe(403);
    const response = await verify(token, "123456");
    expect(response.status).toBe(400);
    expect(await message(response)).toBe(TOTP_NOT_ENROLLED);
    await payload.delete({ collection: "users", id: other.id, overrideAccess: true });
  });

  it("refuses the code check without a session and from another site's page (CSRF)", async () => {
    const anonymous = await rest("POST", "/api/users/totp/verify", { json: { code: "123456" } });
    expect(anonymous.status).toBe(401);
    expect(await message(anonymous)).toBe(TOTP_SESSION_EXPIRED);

    const login = await rest("POST", "/api/users/login", {
      headers: { origin: await siteOrigin(), "x-real-ip": nextIp() },
      json: { email: admin.email, password: TEST_PASSWORD },
    });
    const sessionCookie = (login.headers.get("set-cookie") ?? "").split(";")[0]!;
    const code = await freshCode(adminSecret, usedAdminSteps);
    const foreign = await rest("POST", "/api/users/totp/verify", {
      headers: { cookie: sessionCookie, origin: "https://evil.example", "x-real-ip": nextIp() },
      json: { code },
    });
    expect(foreign.status).toBe(401);
    const own = await rest("POST", "/api/users/totp/verify", {
      headers: { cookie: sessionCookie, origin: await siteOrigin(), "x-real-ip": nextIp() },
      json: { code },
    });
    expect(own.status).toBe(200);
  });
});

describe("Editor (NFR-055: optional, off by default)", () => {
  it("logs in and works without a code", async () => {
    const token = await tokenFor(payload, editor.email, TEST_PASSWORD);
    const own = await rest("GET", "/api/users", { headers: jwt(token) });
    expect(own.status).toBe(200);
    expect((await rest("GET", "/api/globals/notifications", { headers: jwt(token) })).status).toBe(200);
    const response = await verify(token, "123456");
    expect(response.status).toBe(400);
    expect(await message(response)).toBe(TOTP_NOT_ENROLLED);
  });

  it("must confirm with a code once the developer switches it on, and works again after it is off", async () => {
    const { secret } = await enrollTotp(payload, editor.id);
    const token = await tokenFor(payload, editor.email, TEST_PASSWORD);
    expect((await rest("GET", "/api/globals/notifications", { headers: jwt(token) })).status).toBe(403);
    const response = await verify(token, totpCode(secret, Date.now()));
    expect(response.status).toBe(200);
    const cookie = secondFactorCookie(response);
    expect((await rest("GET", "/api/globals/notifications", { headers: { ...jwt(token), cookie } })).status).toBe(200);

    await disableTotp(payload, editor.id);
    const after = await tokenFor(payload, editor.email, TEST_PASSWORD);
    expect((await rest("GET", "/api/globals/notifications", { headers: jwt(after) })).status).toBe(200);
  });

  it("never switches an Administrator's code off", async () => {
    await expect(disableTotp(payload, admin.id)).rejects.toThrow(/NFR-055/);
  });
});

describe("secret storage and re-enrolment (ADR-008.9)", () => {
  it("stores the secret encrypted and never returns it through the API", async () => {
    const stored = await payload.findByID({ collection: "users", id: admin.id, overrideAccess: true, showHiddenFields: true });
    expect(stored.totpSecret).toMatch(/^v1\./);
    expect(stored.totpSecret).not.toContain(adminSecret);
    expect(await readTotpSecret(payload, admin.id)).toBe(adminSecret);

    const plain = await payload.findByID({ collection: "users", id: admin.id, overrideAccess: true });
    expect(plain).not.toHaveProperty("totpSecret");
    expect(plain.totpEnabled).toBe(true);

    const token = await tokenFor(payload, admin.email, TEST_PASSWORD);
    const cookie = secondFactorCookie(await verify(token, await freshCode(adminSecret, usedAdminSteps)));
    const body = await (await rest("GET", `/api/users/${admin.id}`, { headers: { ...jwt(token), cookie } })).text();
    expect(body).not.toContain("totpSecret");
    expect(body).not.toContain(adminSecret);
  });

  it("answers with a Serbian message when the stored secret cannot be decrypted", async () => {
    const other = await payload.create({
      collection: "users",
      data: { email: "pokvaren-admin@test.pregmat.local", password: TEST_PASSWORD, role: "admin" },
      overrideAccess: true,
    });
    // As after a PAYLOAD_SECRET change: a value encrypted with another key.
    await payload.update({ collection: "users", id: other.id, data: { totpSecret: "v1.AAAAAAAAAAAAAAAA.AAAAAAAAAAAAAAAAAAAAAA.AAAA", totpEnabled: true }, overrideAccess: true });
    const response = await verify(await tokenFor(payload, other.email, TEST_PASSWORD), "123456");
    expect(response.status).toBe(500);
    expect(await message(response)).toBe(TOTP_SECRET_UNREADABLE);
    await payload.delete({ collection: "users", id: other.id, overrideAccess: true });
  });

  it("refuses an Editor setting the second-factor fields through the API", async () => {
    const token = await tokenFor(payload, editor.email, TEST_PASSWORD);
    await rest("PATCH", `/api/users/${editor.id}`, { headers: jwt(token), json: { totpEnabled: true, totpSecret: "v1.x.y.z" } });
    const stored = await payload.findByID({ collection: "users", id: editor.id, overrideAccess: true, showHiddenFields: true });
    expect(stored.totpEnabled).toBe(false);
    expect(stored.totpSecret ?? null).toBeNull();
  });

  it("re-enrolment replaces the secret and logs the account out everywhere", async () => {
    const token = await tokenFor(payload, admin.email, TEST_PASSWORD);
    const { secret } = await enrollTotp(payload, admin.id);
    expect(secret).not.toBe(adminSecret);
    const me = (await (await rest("GET", "/api/users/me", { headers: jwt(token) })).json()) as { user: unknown };
    expect(me.user).toBeNull();

    const fresh = await tokenFor(payload, admin.email, TEST_PASSWORD);
    const old = await verify(fresh, totpCode(adminSecret, Date.now()));
    if (totpCode(adminSecret, Date.now()) !== totpCode(secret, Date.now())) expect(old.status).toBe(400);
    adminSecret = secret;
    usedAdminSteps.clear();
  });
});
