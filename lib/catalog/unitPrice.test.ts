import { describe, expect, it } from "vitest";
import { formatPrice } from "./format";
import { unitPrice } from "./unitPrice";

describe("unitPrice (FR-026, US-004)", () => {
  it("gives 60 RSD / kg for 1.500 RSD per kom with 25 kg", () => {
    const result = unitPrice({ unit: "kom", price: 1500, packageQty: 25, packageQtyUnit: "kg" });
    expect(result).toEqual({ price: 60, unit: "kg" });
    expect(`${formatPrice(result!.price)} / ${result!.unit}`).toBe("60 RSD / kg");
  });

  it("works for pak as well as kom", () => {
    expect(unitPrice({ unit: "pak", price: 900, packageQty: 6, packageQtyUnit: "m²" })).toEqual({ price: 150, unit: "m²" });
  });

  it("gives none without a package quantity or its unit", () => {
    expect(unitPrice({ unit: "kom", price: 6, packageQty: null, packageQtyUnit: null })).toBeNull();
    expect(unitPrice({ unit: "kom", price: 6, packageQty: 5, packageQtyUnit: null })).toBeNull();
    expect(unitPrice({ unit: "kom", price: 6, packageQty: null, packageQtyUnit: "kg" })).toBeNull();
  });

  it("gives none for products sold per kg, l, m or m², even with a package", () => {
    expect(unitPrice({ unit: "m²", price: 1590, packageQty: 6, packageQtyUnit: "m²" })).toBeNull();
    expect(unitPrice({ unit: "kg", price: 9, packageQty: 25, packageQtyUnit: "kg" })).toBeNull();
    expect(unitPrice({ unit: "l", price: 450, packageQty: 1, packageQtyUnit: "l" })).toBeNull();
    expect(unitPrice({ unit: "m", price: 120, packageQty: 4, packageQtyUnit: "m" })).toBeNull();
  });

  it("rounds half up to whole RSD", () => {
    expect(unitPrice({ unit: "kom", price: 1251, packageQty: 2, packageQtyUnit: "kg" })?.price).toBe(626); // 625,5
    expect(unitPrice({ unit: "kom", price: 1249, packageQty: 2, packageQtyUnit: "kg" })?.price).toBe(625); // 624,5
    expect(unitPrice({ unit: "kom", price: 100, packageQty: 3, packageQtyUnit: "kg" })?.price).toBe(33); // 33,3
  });

  it("handles decimal package quantities exactly", () => {
    expect(unitPrice({ unit: "kom", price: 890, packageQty: 0.75, packageQtyUnit: "l" })?.price).toBe(1187); // 1186,67
    expect(unitPrice({ unit: "kom", price: 650, packageQty: 0.9, packageQtyUnit: "kg" })?.price).toBe(722); // 722,2
  });

  it("gives none for a zero package quantity", () => {
    expect(unitPrice({ unit: "kom", price: 100, packageQty: 0, packageQtyUnit: "kg" })).toBeNull();
  });
});
