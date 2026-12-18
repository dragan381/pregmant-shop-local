import { describe, expect, it } from "vitest";
import { makeProduct } from "@/tests/factories";
import { compareByDiscount, discountAmount, isOnPromotion, topPromotions } from "./promotion";

describe("isOnPromotion (BR-009)", () => {
  it("is true only when the old price is greater than the price", () => {
    expect(isOnPromotion({ price: 900, oldPrice: 1100 })).toBe(true);
    expect(isOnPromotion({ price: 900, oldPrice: 900 })).toBe(false);
    expect(isOnPromotion({ price: 900, oldPrice: 800 })).toBe(false);
    expect(isOnPromotion({ price: 900, oldPrice: null })).toBe(false);
  });
});

describe("discountAmount", () => {
  it("is the old price minus the price, or 0 without a promotion", () => {
    expect(discountAmount({ price: 900, oldPrice: 1100 })).toBe(200);
    expect(discountAmount({ price: 900, oldPrice: 800 })).toBe(0);
    expect(discountAmount({ price: 900, oldPrice: null })).toBe(0);
  });
});

describe("topPromotions (FR-057, US-010)", () => {
  it("returns the 8 promoted products with the largest discount out of 10, ignoring the rest", () => {
    const promoted = Array.from({ length: 10 }, (_, index) =>
      makeProduct({ sku: `AKC-${String(index + 1).padStart(2, "0")}`, oldPrice: 1000, price: 1000 - (index + 1) * 50 }),
    );
    const regular = [makeProduct({ price: 10 }), makeProduct({ price: 900, oldPrice: 900 })];
    const top = topPromotions([...regular, ...promoted], 8);
    expect(top.map((product) => product.sku)).toEqual([
      "AKC-10",
      "AKC-09",
      "AKC-08",
      "AKC-07",
      "AKC-06",
      "AKC-05",
      "AKC-04",
      "AKC-03",
    ]);
  });

  it("orders by share of the old price, not by amount", () => {
    const paint = makeProduct({ sku: "BOJ-004", price: 2100, oldPrice: 2490 }); // 390 RSD, 15,7 %
    const insulation = makeProduct({ sku: "IZO-008", price: 170, oldPrice: 450 }); // 280 RSD, 62,2 %
    expect(topPromotions([paint, insulation], 8).map((p) => p.sku)).toEqual(["IZO-008", "BOJ-004"]);
  });

  it("breaks an equal share by the larger amount, then by šifra", () => {
    const small = makeProduct({ sku: "A-2", price: 90, oldPrice: 100 });
    const large = makeProduct({ sku: "A-3", price: 900, oldPrice: 1000 });
    const sameAsSmall = makeProduct({ sku: "A-1", price: 90, oldPrice: 100 });
    expect([small, large, sameAsSmall].sort(compareByDiscount).map((p) => p.sku)).toEqual(["A-3", "A-1", "A-2"]);
  });

  it("returns fewer when fewer are promoted, and none for a limit of 0", () => {
    const one = makeProduct({ price: 90, oldPrice: 100 });
    expect(topPromotions([one], 8)).toEqual([one]);
    expect(topPromotions([one], 0)).toEqual([]);
  });
});
