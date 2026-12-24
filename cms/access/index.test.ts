import type { PayloadRequest } from "payload";
import { describe, expect, it } from "vitest";
import { SECOND_FACTOR_COOKIE, signSecondFactor } from "../../lib/security/secondFactorCookie";
import { deriveKey } from "../../lib/security/secretBox";
import { needsSecondFactor } from "../auth/secondFactor";
import { adminOrSelf, adminOrSelfRead, anyone, isAdmin, isAdminUser, isStaff, isStaffUser, nobody, publishedOnly } from "./index";

type AccessArgs = Parameters<typeof isAdmin>[0];
const asArgs = (user: { id: number; role: string } | null): AccessArgs => ({ req: { user } as unknown as PayloadRequest });

const admin = { id: 1, role: "admin" };
const editor = { id: 2, role: "editor" };
const unknownRole = { id: 3, role: "guest" };

describe("role predicates (requirements §3.1)", () => {
  it("knows Administrators and staff", () => {
    expect(isAdminUser(admin)).toBe(true);
    expect(isAdminUser(editor)).toBe(false);
    expect(isStaffUser(admin)).toBe(true);
    expect(isStaffUser(editor)).toBe(true);
    expect(isStaffUser(unknownRole)).toBe(false);
    expect(isStaffUser(null)).toBe(false);
    expect(isStaffUser(undefined)).toBe(false);
  });
});

describe("access functions", () => {
  it("gives anyone and nobody their fixed answers", () => {
    expect(anyone(asArgs(null))).toBe(true);
    expect(nobody(asArgs(admin))).toBe(false);
  });

  it("limits isAdmin and isStaff by role", () => {
    expect(isAdmin(asArgs(admin))).toBe(true);
    expect(isAdmin(asArgs(editor))).toBe(false);
    expect(isStaff(asArgs(editor))).toBe(true);
    expect(isStaff(asArgs(null))).toBe(false);
    expect(isStaff(asArgs(unknownRole))).toBe(false);
  });

  it("shows anonymous visitors only published products (FR-109)", () => {
    expect(publishedOnly(asArgs(null))).toEqual({ status: { equals: "objavljen" } });
    expect(publishedOnly(asArgs(unknownRole))).toEqual({ status: { equals: "objavljen" } });
    expect(publishedOnly(asArgs(editor))).toBe(true);
  });

  it("lets an Editor reach only their own account (M6)", () => {
    expect(adminOrSelf(asArgs(admin))).toBe(true);
    expect(adminOrSelf(asArgs(editor))).toEqual({ id: { equals: 2 } });
    expect(adminOrSelf(asArgs(null))).toBe(false);
  });
});

describe("second factor gate (NFR-055, Phase 7.4 D4)", () => {
  const payload = { secret: "unit-test-payload-secret-of-32-characters" };
  const sid = "sid-1";
  const sessionAdmin = { id: 1, role: "admin", _strategy: "local-jwt", _sid: sid };
  const sessionEditor = { id: 2, role: "editor", _strategy: "local-jwt", _sid: "sid-2" };
  const cookieFor = (userId: number, forSid: string) =>
    `${SECOND_FACTOR_COOKIE}=${signSecondFactor({ userId, sid: forSid }, Date.now(), deriveKey(payload.secret, "totp-session"))}`;
  const withSession = (user: object | null, cookie?: string): AccessArgs => ({
    req: { user, payload, headers: new Headers(cookie ? { cookie } : {}) } as unknown as PayloadRequest,
  });

  it("knows who owes a code: every Administrator, an Editor only when switched on", () => {
    expect(needsSecondFactor({ role: "admin" })).toBe(true);
    expect(needsSecondFactor({ role: "editor" })).toBe(false);
    expect(needsSecondFactor({ role: "editor", totpEnabled: true })).toBe(true);
    expect(needsSecondFactor(null)).toBe(false);
  });

  it("gives an Administrator session without the cookie no staff rights", () => {
    const args = withSession(sessionAdmin);
    expect(isAdmin(args)).toBe(false);
    expect(isStaff(args)).toBe(false);
    expect(publishedOnly(args)).toEqual({ status: { equals: "objavljen" } });
    expect(adminOrSelf(args)).toBe(false);
  });

  it("still lets that session read its own account (admin layout, /api/users/me)", () => {
    expect(adminOrSelfRead(withSession(sessionAdmin))).toEqual({ id: { equals: 1 } });
    expect(adminOrSelfRead(withSession(null))).toBe(false);
  });

  it("restores the rights with a cookie for this user and this session only", () => {
    expect(isAdmin(withSession(sessionAdmin, cookieFor(1, sid)))).toBe(true);
    expect(adminOrSelfRead(withSession(sessionAdmin, cookieFor(1, sid)))).toBe(true);
    expect(isAdmin(withSession(sessionAdmin, cookieFor(1, "older-session")))).toBe(false);
    expect(isAdmin(withSession(sessionAdmin, cookieFor(9, sid)))).toBe(false);
  });

  it("lets an Editor without a code work, and holds one whose code is switched on", () => {
    expect(isStaff(withSession(sessionEditor))).toBe(true);
    expect(isStaff(withSession({ ...sessionEditor, totpEnabled: true }))).toBe(false);
    expect(isStaff(withSession({ ...sessionEditor, totpEnabled: true }, cookieFor(2, "sid-2")))).toBe(true);
  });

  it("trusts a user that server code passes to the Local API (no _strategy)", () => {
    expect(isAdmin(withSession({ id: 1, role: "admin" }))).toBe(true);
  });
});
