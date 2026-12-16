import { describe, expect, it } from "vitest";
import { lineTotal, priceLines } from "./priceLines";

describe("lineTotal (BR-002)", () => {
  it("multiplies price by quantity", () => {
    expect(lineTotal(850, 10)).toBe(8500);
  });

  it("rounds half up to whole RSD", () => {
    expect(lineTotal(1251, 2.5)).toBe(3128); // 3127,5
    expect(lineTotal(1, 0.49)).toBe(0); // 0,49
    expect(lineTotal(1, 0.5)).toBe(1); // 0,5
    expect(lineTotal(333, 0.33)).toBe(110); // 109,89
  });

  it("is exact where floating point is not", () => {
    // 0.29 × 100 in floating point is 28.999999999999996
    expect(lineTotal(100, 0.29)).toBe(29);
    expect(lineTotal(10_000_000, 99999.99)).toBe(999_999_900_000);
  });
});

describe("priceLines (BR-002)", () => {
  it("adds the line totals into the 'Okvirni iznos'", () => {
    const result = priceLines([
      { unitPrice: 850, quantity: 10 },
      { unitPrice: 1251, quantity: 2.5 },
    ]);
    expect(result.lines.map((line) => line.lineTotal)).toEqual([8500, 3128]);
    expect(result.total).toBe(11628);
  });

  it("leaves excluded lines out of the total but still prices them", () => {
    const result = priceLines([
      { unitPrice: 850, quantity: 10 },
      { unitPrice: 900, quantity: 1, excluded: true },
    ]);
    expect(result.lines[1].lineTotal).toBe(900);
    expect(result.total).toBe(8500);
  });

  it("keeps the caller's extra fields", () => {
    const result = priceLines([{ unitPrice: 2, quantity: 3, id: "x" }]);
    expect(result.lines[0]).toEqual({ unitPrice: 2, quantity: 3, id: "x", lineTotal: 6 });
  });

  it("is 0 for an empty cart", () => {
    expect(priceLines([]).total).toBe(0);
  });
});
