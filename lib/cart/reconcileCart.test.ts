import { describe, expect, it } from "vitest";
import { formatPrice } from "@/lib/catalog/format";
import { priceChanged, productUnavailable } from "@/lib/messages/sr";
import { reconcileCart } from "./reconcileCart";
import type { CartLine, CurrentProduct } from "./types";

function cartLine(productId: string, price: number, quantity: number, name = `Proizvod ${productId}`): CartLine {
  return {
    productId,
    quantity,
    product: { sku: `S-${productId}`, slug: `p-${productId}`, name, brand: null, unit: "kom", packaging: null, price, quantityStep: null, imageUrl: null },
  };
}

function current(id: string, price: number, overrides: Partial<CurrentProduct> = {}): CurrentProduct {
  return { id, sku: `S-${id}`, slug: `p-${id}`, name: `Proizvod ${id}`, brand: null, unit: "kom", packaging: null, price, quantityStep: null, outOfStock: false, ...overrides };
}

describe("reconcileCart (FR-036, US-005)", () => {
  it("keeps unchanged lines and totals them", () => {
    const result = reconcileCart([cartLine("1", 850, 10)], [current("1", 850)]);
    expect(result.lines[0]).toMatchObject({ status: "ok", previousPrice: null, lineTotal: 8500 });
    expect(result.total).toBe(8500);
  });

  it("uses the new price and reports the old one", () => {
    const result = reconcileCart([cartLine("1", 850, 10, "Portland cement 25 kg")], [current("1", 900, { name: "Portland cement 25 kg" })]);
    const [line] = result.lines;
    expect(line).toMatchObject({ status: "priceChanged", previousPrice: 850, lineTotal: 9000 });
    expect(line.product.price).toBe(900);
    expect(result.total).toBe(9000);
    expect(priceChanged(line.product.name, formatPrice(line.product.price))).toBe(
      "Cena proizvoda Portland cement 25 kg je promenjena na 900 RSD.",
    );
  });

  it("marks a product in 'Nacrt' or deleted as no longer available and leaves it out of the total", () => {
    const result = reconcileCart([cartLine("1", 850, 10), cartLine("2", 100, 1)], [current("2", 100)]);
    expect(result.lines[0].status).toBe("unavailable");
    expect(result.total).toBe(100);
    expect(productUnavailable).toBe("Proizvod više nije dostupan");
  });

  it("marks a flagged product 'Nema na stanju' and leaves it out of the total", () => {
    const result = reconcileCart([cartLine("1", 850, 10), cartLine("2", 100, 1)], [current("1", 850, { outOfStock: true }), current("2", 100)]);
    expect(result.lines[0].status).toBe("outOfStock");
    expect(result.total).toBe(100);
  });

  it("flags out of stock before a price change, and reports the change once the flag is lifted", () => {
    const flagged = reconcileCart([cartLine("1", 850, 1)], [current("1", 900, { outOfStock: true })]);
    expect(flagged.lines[0]).toMatchObject({ status: "outOfStock", previousPrice: null });
    expect(flagged.nextLines[0].product.price).toBe(850);

    const later = reconcileCart(flagged.nextLines, [current("1", 900)]);
    expect(later.lines[0]).toMatchObject({ status: "priceChanged", previousPrice: 850, lineTotal: 900 });
  });

  it("shows the current name and brand", () => {
    const result = reconcileCart([cartLine("1", 850, 1, "Stari naziv")], [current("1", 850, { name: "Novi naziv", brand: "Gradex" })]);
    expect(result.lines[0].product).toMatchObject({ name: "Novi naziv", brand: "Gradex" });
  });

  it("returns refreshed lines to store, keeping unavailable lines unchanged", () => {
    const lines = [cartLine("1", 850, 10), cartLine("2", 100, 1)];
    const result = reconcileCart(lines, [current("1", 900)]);
    expect(result.nextLines[0].product.price).toBe(900);
    expect(result.nextLines[1]).toEqual(lines[1]);
  });

  it("is empty for an empty cart", () => {
    expect(reconcileCart([], [])).toEqual({ lines: [], total: 0, nextLines: [] });
  });
});
