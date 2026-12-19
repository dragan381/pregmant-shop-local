import { describe, expect, it } from "vitest";
import { makeProduct } from "@/tests/factories";
import { MAX_QUANTITY } from "@/lib/catalog/format";
import { cartCount, cartReducer, checkAdd, EMPTY_CART, MAX_CART_LINES, type CartState } from "./cartReducer";
import { toCartSnapshot } from "./snapshot";

const cement = makeProduct({ name: "Portland cement 25 kg", price: 850, images: [{ url: "/c.jpg", alt: "", width: 1, height: 1 }] });
const tiles = makeProduct({ name: "Keramičke pločice 30×60", unit: "m²", price: 1251 });

function add(state: CartState, product = cement, quantity = 1): CartState {
  return cartReducer(state, { type: "add", productId: product.id, product: toCartSnapshot(product), quantity });
}

describe("cartReducer add (FR-033, US-003)", () => {
  it("adds a new line", () => {
    const state = add(EMPTY_CART, cement, 10);
    expect(state.lines).toEqual([{ productId: cement.id, quantity: 10, product: toCartSnapshot(cement) }]);
  });

  it("adds to the existing line instead of making a second one", () => {
    const state = add(add(EMPTY_CART, cement, 10), cement, 5);
    expect(state.lines).toHaveLength(1);
    expect(state.lines[0].quantity).toBe(15);
    expect(cartCount(state)).toBe(1);
  });

  it("adds decimal quantities exactly", () => {
    const state = add(add(EMPTY_CART, tiles, 0.1), tiles, 0.2);
    expect(state.lines[0].quantity).toBe(0.3);
  });

  it("keeps the previous quantity when the sum would pass 99999,99 (BR-008)", () => {
    const before = add(EMPTY_CART, cement, 99999);
    expect(checkAdd(before, cement.id, 5)).toBe("invalidQuantity");
    expect(add(before, cement, 5)).toBe(before);
    expect(add(before, cement, 0.99).lines[0].quantity).toBe(MAX_QUANTITY);
  });

  it("refuses a 101st product but still adds to an existing line (ADR-008.5)", () => {
    let state = EMPTY_CART;
    for (let i = 0; i < MAX_CART_LINES; i++) state = add(state, makeProduct(), 1);
    expect(state.lines).toHaveLength(MAX_CART_LINES);
    const extra = makeProduct();
    expect(checkAdd(state, extra.id, 1)).toBe("tooManyLines");
    expect(add(state, extra, 1)).toBe(state);
    const first = state.lines[0];
    expect(checkAdd(state, first.productId, 1)).toBe("ok");
  });

  it("reports an invalid quantity before adding", () => {
    expect(checkAdd(EMPTY_CART, cement.id, 0)).toBe("invalidQuantity");
    expect(checkAdd(EMPTY_CART, cement.id, 2.5)).toBe("ok");
  });

  it("refreshes the stored product copy on a repeated add", () => {
    const first = add(EMPTY_CART, cement, 1);
    const repriced = { ...cement, price: 900 };
    const state = add(first, repriced, 1);
    expect(state.lines[0].product.price).toBe(900);
  });

  it("ignores an invalid quantity", () => {
    expect(add(EMPTY_CART, cement, 0)).toBe(EMPTY_CART);
    expect(add(EMPTY_CART, cement, 1.234)).toBe(EMPTY_CART);
  });

  it("keeps lines in the order they were added", () => {
    const state = add(add(EMPTY_CART, cement), tiles);
    expect(state.lines.map((line) => line.productId)).toEqual([cement.id, tiles.id]);
  });
});

describe("cartReducer other actions (FR-033, FR-038)", () => {
  const twoLines = add(add(EMPTY_CART, cement, 10), tiles, 2.5);

  it("sets a valid quantity and ignores an invalid one", () => {
    expect(cartReducer(twoLines, { type: "setQuantity", productId: tiles.id, quantity: 4 }).lines[1].quantity).toBe(4);
    expect(cartReducer(twoLines, { type: "setQuantity", productId: tiles.id, quantity: -1 })).toBe(twoLines);
  });

  it("stores quantities as whole hundredths, without float noise", () => {
    const state = cartReducer(twoLines, { type: "setQuantity", productId: tiles.id, quantity: 0.07 + 1 });
    expect(state.lines[1].quantity).toBe(1.07);
  });

  it("hydrates stored lines first and keeps a line added before the stored cart was read", () => {
    const early = add(EMPTY_CART, tiles, 3);
    const stored = add(EMPTY_CART, cement, 10).lines;
    const state = cartReducer(early, { type: "hydrate", lines: stored });
    expect(state.lines.map((line) => [line.productId, line.quantity])).toEqual([
      [cement.id, 10],
      [tiles.id, 3],
    ]);
    // A product in both keeps the stored line.
    const both = cartReducer(add(EMPTY_CART, cement, 1), { type: "hydrate", lines: stored });
    expect(both.lines).toEqual(stored);
  });

  it("removes one line and keeps the other (US-005)", () => {
    const state = cartReducer(twoLines, { type: "remove", productId: cement.id });
    expect(state.lines.map((line) => line.productId)).toEqual([tiles.id]);
  });

  it("clears the cart", () => {
    expect(cartReducer(twoLines, { type: "clear" })).toEqual(EMPTY_CART);
  });

  it("replaces all lines", () => {
    expect(cartReducer(EMPTY_CART, { type: "replace", lines: twoLines.lines })).toEqual(twoLines);
  });
});

describe("cartCount (FR-037)", () => {
  it("counts lines, not quantities", () => {
    expect(cartCount(EMPTY_CART)).toBe(0);
    expect(cartCount(add(add(EMPTY_CART, cement, 10), tiles, 2.5))).toBe(2);
  });
});

describe("toCartSnapshot", () => {
  it("keeps the display fields and the main image", () => {
    expect(toCartSnapshot(cement)).toEqual({
      sku: cement.sku,
      slug: cement.slug,
      name: "Portland cement 25 kg",
      brand: null,
      unit: "kom",
      packaging: null,
      price: 850,
      quantityStep: null,
      imageUrl: "/c.jpg",
    });
    expect(toCartSnapshot(tiles).imageUrl).toBeNull();
  });
});

describe("refresh (FR-036 cart check)", () => {
  it("refreshes only the checked lines and keeps their current quantities", () => {
    let state = add(add(EMPTY_CART, cement, 10), tiles, 2.5);
    state = cartReducer(state, { type: "setQuantity", productId: cement.id, quantity: 12 });
    const next = cartReducer(state, {
      type: "refresh",
      checkedIds: [cement.id],
      current: [{ id: cement.id, sku: cement.sku, slug: cement.slug, name: "Novi naziv", brand: "Marka", unit: "kom", packaging: null, price: 900, quantityStep: 5, outOfStock: false }],
    });
    expect(next.lines[0]).toMatchObject({ quantity: 12, product: { name: "Novi naziv", brand: "Marka", price: 900, quantityStep: 5 } });
    expect(next.lines[1]).toBe(state.lines[1]);
  });

  it("keeps a missing product's line as it was (marked, not removed)", () => {
    const state = add(EMPTY_CART, cement, 10);
    expect(cartReducer(state, { type: "refresh", checkedIds: [cement.id], current: [] }).lines).toEqual(state.lines);
  });
});
