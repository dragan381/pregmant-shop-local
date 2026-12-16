import { describe, expect, it } from "vitest";
import { brandKey, cleanBrand, MAX_BRAND_LENGTH, validateBrand } from "./brand";

describe("cleanBrand (BR-022)", () => {
  it("trims and reduces runs of spaces", () => {
    expect(cleanBrand("  Šumadija    Kolor ")).toBe("Šumadija Kolor");
  });

  it("turns empty input into null", () => {
    expect(cleanBrand("   ")).toBeNull();
    expect(cleanBrand(null)).toBeNull();
    expect(cleanBrand(undefined)).toBeNull();
  });
});

describe("validateBrand (BR-022)", () => {
  it("rejects a comma with the Serbian message", () => {
    expect(validateBrand("Ceresit, Henkel")).toEqual({ ok: false, message: "Brend ne sme da sadrži zarez." });
  });

  it("rejects more than 40 characters", () => {
    const result = validateBrand("x".repeat(MAX_BRAND_LENGTH + 1));
    expect(result.ok).toBe(false);
  });

  it("accepts 40 characters and returns the cleaned value", () => {
    expect(validateBrand(` ${"x".repeat(MAX_BRAND_LENGTH)} `)).toEqual({ ok: true, value: "x".repeat(MAX_BRAND_LENGTH) });
  });

  it("accepts an empty brand as no brand", () => {
    expect(validateBrand("")).toEqual({ ok: true, value: null });
  });
});

describe("brandKey (BR-022, FR-030)", () => {
  it("makes spellings that differ in case, diacritics or spaces equal", () => {
    expect(brandKey("Ceresit")).toBe(brandKey("ceresit"));
    expect(brandKey("Šumadija Kolor")).toBe(brandKey("sumadija  kolor"));
    expect(brandKey("Đokić")).toBe(brandKey("Djokic"));
  });

  it("is lower case without diacritics", () => {
    expect(brandKey(" Čelik  Metal ")).toBe("celik metal");
  });
});
