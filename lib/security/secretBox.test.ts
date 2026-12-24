import { describe, expect, it } from "vitest";
import { decryptSecret, deriveKey, encryptSecret } from "./secretBox";

const master = "a-long-test-master-secret-of-32-chars!";

describe("secretBox (ADR-008.9)", () => {
  const key = deriveKey(master, "totp-secret");

  it("round-trips a value and never stores it readable", () => {
    const stored = encryptSecret("JBSWY3DPEHPK3PXP", key);
    expect(stored).toMatch(/^v1\.[\w-]+\.[\w-]+\.[\w-]+$/);
    expect(stored).not.toContain("JBSWY3DPEHPK3PXP");
    expect(decryptSecret(stored, key)).toBe("JBSWY3DPEHPK3PXP");
  });

  it("uses a fresh IV, so one value encrypts differently each time", () => {
    expect(encryptSecret("same", key)).not.toBe(encryptSecret("same", key));
  });

  it("derives different keys per purpose and per master secret", () => {
    expect(deriveKey(master, "a").equals(deriveKey(master, "b"))).toBe(false);
    expect(deriveKey(master, "a").equals(deriveKey(`${master}x`, "a"))).toBe(false);
    expect(deriveKey(master, "a")).toHaveLength(32);
  });

  it("refuses a value changed in the database or made with another key", () => {
    const stored = encryptSecret("JBSWY3DPEHPK3PXP", key);
    const parts = stored.split(".");
    const tampered = [parts[0], parts[1], parts[2], `${parts[3]!.slice(0, -2)}AA`].join(".");
    expect(() => decryptSecret(tampered, key)).toThrow();
    expect(() => decryptSecret(stored, deriveKey(master, "other"))).toThrow();
    expect(() => decryptSecret("plain-text", key)).toThrow(/format/);
    // A shortened tag (GCM would accept 4 bytes without authTagLength) is refused before decrypting.
    expect(() => decryptSecret([parts[0], parts[1], parts[2]!.slice(0, 6), parts[3]].join("."), key)).toThrow(/format/);
  });

  it("requires a master secret", () => {
    expect(() => deriveKey("", "x")).toThrow();
  });
});
