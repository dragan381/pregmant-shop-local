import { describe, expect, it } from "vitest";
import { hasValidPibChecksum, isPibFormat } from "./pib";

describe("PIB (BR-013)", () => {
  it("needs exactly 9 digits", () => {
    expect(isPibFormat("100000008")).toBe(true);
    expect(isPibFormat("12345")).toBe(false);
    expect(isPibFormat("1000000080")).toBe(false);
    expect(isPibFormat("10000000a")).toBe(false);
    expect(isPibFormat("")).toBe(false);
  });

  it("checks the ISO 7064 MOD 11,10 check digit", () => {
    // Synthetic numbers, not real companies: the 9th digit is computed from the first 8.
    expect(hasValidPibChecksum("100000008")).toBe(true);
    expect(hasValidPibChecksum("123456788")).toBe(true);
    expect(hasValidPibChecksum("100000009")).toBe(false);
    expect(hasValidPibChecksum("123450009")).toBe(false);
    expect(hasValidPibChecksum("12345")).toBe(false);
  });
});
