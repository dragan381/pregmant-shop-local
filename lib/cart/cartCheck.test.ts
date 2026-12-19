import { describe, expect, it } from "vitest";
import {
  cartCheckUrl,
  isExcluded,
  mergeCheckMarks,
  parseCartCheckIds,
  parseCartCheckResponse,
  priceCart,
  type LineMark,
} from "./cartCheck";
import type { CartLine, CurrentProduct } from "./types";

function cartLine(productId: string, price: number, quantity = 1): CartLine {
  return {
    productId,
    quantity,
    product: { sku: `S-${productId}`, slug: `p-${productId}`, name: `Proizvod ${productId}`, brand: null, unit: "kom", packaging: null, price, quantityStep: null, imageUrl: null },
  };
}

function current(id: string, price: number, overrides: Partial<CurrentProduct> = {}): CurrentProduct {
  return { id, sku: `S-${id}`, slug: `p-${id}`, name: `Proizvod ${id}`, brand: null, unit: "kom", packaging: null, price, quantityStep: null, outOfStock: false, ...overrides };
}

describe("cart-check ids (ADR-004, ADR-008.1)", () => {
  it("builds the route URL", () => {
    expect(cartCheckUrl(["1", "22"])).toBe("/zahtev/provera?ids=1,22");
  });

  it("parses up to 100 numeric ids and removes duplicates", () => {
    expect(parseCartCheckIds("1,2,2,3")).toEqual(["1", "2", "3"]);
    expect(parseCartCheckIds("")).toEqual([]);
    expect(parseCartCheckIds(null)).toEqual([]);
    expect(parseCartCheckIds(Array.from({ length: 100 }, (_, i) => i + 1).join(","))).toHaveLength(100);
  });

  it.each([
    ["101 ids", Array.from({ length: 101 }, (_, i) => i + 1).join(",")],
    ["a letter", "1,a"],
    ["an injection string", "1' OR 1=1 --"],
    ["an empty item", "1,,2"],
    ["a negative id", "-1"],
    ["a huge value", "1".repeat(5000)],
  ])("rejects %s", (_name, raw) => {
    expect(parseCartCheckIds(raw)).toBeNull();
  });
});

describe("parseCartCheckResponse", () => {
  it("accepts the route's shape and rejects anything else", () => {
    expect(parseCartCheckResponse([current("1", 850)])).toEqual([current("1", 850)]);
    expect(parseCartCheckResponse({ error: "invalid_ids" })).toBeNull();
    expect(parseCartCheckResponse([{ id: "1" }])).toBeNull();
  });
});

describe("mergeCheckMarks (FR-036, US-005)", () => {
  const lines = [cartLine("1", 850, 10), cartLine("2", 100), cartLine("3", 200)];

  it("marks a changed price, a flagged and a missing product", () => {
    const marks = mergeCheckMarks(new Map(), lines, ["1", "2", "3"], [current("1", 900), current("2", 100, { outOfStock: true })]);
    expect(Object.fromEntries(marks)).toEqual({
      "1": { status: "priceChanged", previousPrice: 850 },
      "2": { status: "outOfStock", previousPrice: null },
      "3": { status: "unavailable", previousPrice: null },
    });
  });

  it("keeps a price notice when a later check finds the stored price unchanged", () => {
    const first = mergeCheckMarks(new Map(), lines, ["1"], [current("1", 900)]);
    const refreshed = [cartLine("1", 900, 10), lines[1], lines[2]];
    const second = mergeCheckMarks(first, refreshed, ["1", "2", "3"], [current("1", 900), current("2", 100), current("3", 200)]);
    expect(Object.fromEntries(second)).toEqual({ "1": { status: "priceChanged", previousPrice: 850 } });
  });

  it("clears a flag that was lifted, leaves unchecked lines alone and drops removed lines", () => {
    const previous = new Map<string, LineMark>([
      ["2", { status: "outOfStock", previousPrice: null }],
      ["3", { status: "unavailable", previousPrice: null }],
      ["9", { status: "unavailable", previousPrice: null }],
    ]);
    const marks = mergeCheckMarks(previous, lines, ["2"], [current("2", 100)]);
    expect(Object.fromEntries(marks)).toEqual({ "3": { status: "unavailable", previousPrice: null } });
  });
});

describe("priceCart and isExcluded", () => {
  it("leaves flagged and unavailable lines out of the total; a price change still counts", () => {
    const lines = [cartLine("1", 900, 10), cartLine("2", 100, 3), cartLine("3", 200)];
    const marks = new Map<string, LineMark>([
      ["1", { status: "priceChanged", previousPrice: 850 }],
      ["2", { status: "outOfStock", previousPrice: null }],
      ["3", { status: "unavailable", previousPrice: null }],
    ]);
    const priced = priceCart(lines, marks);
    expect(priced.total).toBe(9000);
    expect(priced.lines.map((line) => line.lineTotal)).toEqual([9000, 300, 200]);
    expect(isExcluded(marks.get("1"))).toBe(false);
    expect(isExcluded(marks.get("2"))).toBe(true);
    expect(isExcluded(undefined)).toBe(false);
  });

  it("recalculates from the remaining product after a removal (US-005)", () => {
    expect(priceCart([cartLine("1", 850, 10)], new Map()).total).toBe(8500);
  });
});
