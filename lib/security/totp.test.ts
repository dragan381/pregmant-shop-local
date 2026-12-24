import { describe, expect, it } from "vitest";
import {
  base32Decode,
  base32Encode,
  generateTotpSecret,
  hotp,
  normaliseCode,
  otpauthUri,
  totpCode,
  totpStep,
  verifyTotp,
} from "./totp";

/** The RFC 4226 / RFC 6238 SHA-1 test key, ASCII "12345678901234567890". */
const RFC_KEY = Buffer.from("12345678901234567890", "ascii");
const RFC_SECRET = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"; // gitleaks:allow (public RFC 6238 test key)

describe("base32 (RFC 4648)", () => {
  it("encodes the RFC test key the way authenticator apps show it", () => {
    expect(base32Encode(RFC_KEY)).toBe(RFC_SECRET);
  });

  it("round-trips random secrets and accepts lower case, spaces and padding", () => {
    const secret = generateTotpSecret();
    expect(secret).toMatch(/^[A-Z2-7]{32}$/);
    expect(base32Encode(base32Decode(secret))).toBe(secret);
    expect(base32Decode("gezd gnbv gy3t qojq gezd gnbv gy3t qojq==").equals(RFC_KEY)).toBe(true);
  });

  it("refuses characters outside the alphabet", () => {
    expect(() => base32Decode("ABC1")).toThrow(/base32/);
  });

  it("gives a new secret every time", () => {
    expect(generateTotpSecret()).not.toBe(generateTotpSecret());
  });
});

describe("HOTP (RFC 4226 appendix D)", () => {
  const expected = ["755224", "287082", "359152", "969429", "338314", "254676", "287922", "162583", "399871", "520489"];
  it.each(expected.map((code, counter) => [counter, code] as const))("counter %i gives %s", (counter, code) => {
    expect(hotp(RFC_KEY, counter)).toBe(code);
  });
});

describe("TOTP (RFC 6238 appendix B, SHA-1, 8 digits)", () => {
  it.each([
    [59, "94287082"],
    [1111111109, "07081804"],
    [1111111111, "14050471"],
    [1234567890, "89005924"],
    [2000000000, "69279037"],
    [20000000000, "65353130"],
  ])("time %i gives %s", (seconds, code) => {
    expect(totpCode(RFC_SECRET, seconds * 1000, 8)).toBe(code);
  });

  it("uses 30-second steps", () => {
    expect(totpStep(59_000)).toBe(1);
    expect(totpStep(60_000)).toBe(2);
  });
});

describe("verifyTotp (NFR-055)", () => {
  const now = 1_766_500_000_000;
  const secret = generateTotpSecret();

  it("accepts the current code and returns its step", () => {
    expect(verifyTotp(secret, totpCode(secret, now), now)).toBe(totpStep(now));
  });

  it("accepts the previous and the next step, not two away", () => {
    expect(verifyTotp(secret, totpCode(secret, now - 30_000), now)).toBe(totpStep(now) - 1);
    expect(verifyTotp(secret, totpCode(secret, now + 30_000), now)).toBe(totpStep(now) + 1);
    const old = totpCode(secret, now - 60_000);
    // A code two steps old can, rarely, equal one inside the window; only assert when it differs.
    if (![-1, 0, 1].some((offset) => totpCode(secret, now + offset * 30_000) === old)) {
      expect(verifyTotp(secret, old, now)).toBeNull();
    }
  });

  it("refuses a code made with another secret", () => {
    const other = generateTotpSecret();
    const code = totpCode(other, now);
    if (![-1, 0, 1].some((offset) => totpCode(secret, now + offset * 30_000) === code)) {
      expect(verifyTotp(secret, code, now)).toBeNull();
    }
  });

  it("accepts spaces and a dash, refuses anything that is not six digits", () => {
    const code = totpCode(secret, now);
    expect(verifyTotp(secret, `${code.slice(0, 3)} ${code.slice(3)}`, now)).toBe(totpStep(now));
    expect(normaliseCode("123-456")).toBe("123456");
    for (const bad of ["12345", "1234567", "12345a", "", null, 123456, undefined]) {
      expect(normaliseCode(bad)).toBeNull();
      expect(verifyTotp(secret, bad, now)).toBeNull();
    }
  });
});

describe("otpauthUri", () => {
  it("builds the Key URI an authenticator app imports", () => {
    const uri = otpauthUri({ secret: RFC_SECRET, account: "admin@primer.rs", issuer: "PREGMAT" });
    expect(uri).toBe(
      `otpauth://totp/PREGMAT:admin%40primer.rs?secret=${RFC_SECRET}&issuer=PREGMAT&algorithm=SHA1&digits=6&period=30`,
    );
  });
});
