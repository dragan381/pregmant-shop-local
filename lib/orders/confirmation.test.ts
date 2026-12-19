import { describe, expect, it } from "vitest";
import type { CurrentProduct } from "@/lib/cart/types";
import { priceOrder } from "./confirmation";

function product(id: string, price: number, overrides: Partial<CurrentProduct> = {}): CurrentProduct {
  return { id, sku: `S-${id}`, slug: `p-${id}`, name: `Proizvod ${id}`, brand: null, unit: "kom", packaging: null, price, quantityStep: null, outOfStock: false, ...overrides };
}

describe("priceOrder (BR-002, FR-126)", () => {
  it("prices from the server's data with half-up rounding", () => {
    const result = priceOrder(
      [
        { productId: "1", quantity: 10 },
        { productId: "2", quantity: 2.5 },
      ],
      [product("1", 850), product("2", 1251, { unit: "m²", brand: "Knauf" })],
    );
    expect(result).toEqual({
      ok: true,
      total: 11628,
      lines: [
        { productId: "1", name: "Proizvod 1", brand: null, sku: "S-1", quantity: 10, unit: "kom", lineTotal: 8500 },
        { productId: "2", name: "Proizvod 2", brand: "Knauf", sku: "S-2", quantity: 2.5, unit: "m²", lineTotal: 3128 },
      ],
    });
  });

  it("is unavailable when a product is missing or flagged", () => {
    const result = priceOrder(
      [
        { productId: "1", quantity: 1 },
        { productId: "2", quantity: 1 },
        { productId: "3", quantity: 1 },
      ],
      [product("1", 100), product("2", 100, { outOfStock: true })],
    );
    expect(result).toEqual({ ok: false, unavailableIds: ["2", "3"] });
  });
});
