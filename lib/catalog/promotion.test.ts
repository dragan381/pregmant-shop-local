import { describe, expect, it } from "vitest";
import { isOnPromotion } from "./promotion";

describe("isOnPromotion (BR-009)", () => {
  it("is true only when the old price is greater than the price", () => {
    expect(isOnPromotion({ price: 900, oldPrice: 1100 })).toBe(true);
    expect(isOnPromotion({ price: 900, oldPrice: 900 })).toBe(false);
    expect(isOnPromotion({ price: 900, oldPrice: 800 })).toBe(false);
    expect(isOnPromotion({ price: 900, oldPrice: null })).toBe(false);
  });
});
