import { describe, expect, it } from "vitest";
import {
  SECOND_FACTOR_COOKIE,
  SECOND_FACTOR_MAX_AGE_SECONDS,
  readCookie,
  secondFactorSetCookie,
  signSecondFactor,
  verifySecondFactor,
} from "./secondFactorCookie";
import { deriveKey } from "./secretBox";

const key = deriveKey("a-long-test-master-secret-of-32-chars!", "totp-session");
const binding = { userId: 7, sid: "0b6f3c1e-2a0d-4c34-9d43-6b3d2f1f8f10" };
const now = 1_766_500_000_000;

describe("second factor cookie (Phase 7.4 D3)", () => {
  it("is valid for the same user and session until it expires", () => {
    const value = signSecondFactor(binding, now, key);
    expect(verifySecondFactor(value, binding, now, key)).toBe(true);
    expect(verifySecondFactor(value, binding, now + SECOND_FACTOR_MAX_AGE_SECONDS * 1000 - 1, key)).toBe(true);
    expect(verifySecondFactor(value, binding, now + SECOND_FACTOR_MAX_AGE_SECONDS * 1000, key)).toBe(false);
  });

  it("is refused for another user, another session or another key", () => {
    const value = signSecondFactor(binding, now, key);
    expect(verifySecondFactor(value, { ...binding, userId: 8 }, now, key)).toBe(false);
    expect(verifySecondFactor(value, { ...binding, sid: "other-session" }, now, key)).toBe(false);
    expect(verifySecondFactor(value, binding, now, deriveKey("another-master-secret-32-characters", "totp-session"))).toBe(false);
  });

  it("is refused when the expiry was changed or the value is malformed", () => {
    const value = signSecondFactor(binding, now, key);
    const [, sig] = value.split(".");
    expect(verifySecondFactor(`${now + 10 ** 9}.${sig}`, binding, now, key)).toBe(false);
    for (const bad of [undefined, "", "x", `${now}.`, `${now}.${sig}x`, `abc.${sig}`]) {
      expect(verifySecondFactor(bad, binding, now, key)).toBe(false);
    }
  });

  it("is refused without a session id", () => {
    const value = signSecondFactor({ ...binding, sid: "" }, now, key);
    expect(verifySecondFactor(value, { ...binding, sid: "" }, now, key)).toBe(false);
  });

  it("reads the cookie from a Cookie header", () => {
    expect(readCookie(`payload-token=abc; ${SECOND_FACTOR_COOKIE}=123.sig; other=1`, SECOND_FACTOR_COOKIE)).toBe("123.sig");
    expect(readCookie("payload-token=abc", SECOND_FACTOR_COOKIE)).toBeUndefined();
    expect(readCookie(null, SECOND_FACTOR_COOKIE)).toBeUndefined();
  });

  it("sets an HttpOnly, SameSite=Lax cookie, Secure on https", () => {
    expect(secondFactorSetCookie("v", false)).toBe(`${SECOND_FACTOR_COOKIE}=v; Path=/; Max-Age=28800; HttpOnly; SameSite=Lax`);
    expect(secondFactorSetCookie("v", true)).toMatch(/; Secure$/);
  });
});
