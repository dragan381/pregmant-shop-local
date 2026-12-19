import { isValidQuantity, MAX_QUANTITY, toHundredths } from "@/lib/catalog/format";
import type { ProductId } from "@/lib/catalog/types";
import { ORDER_LIMITS } from "@/lib/orders/limits";
import { reconcileCart } from "./reconcileCart";
import type { CartLine, CartProductSnapshot, CurrentProduct } from "./types";

/** Matches the server's line limit for one request (ADR-008.5). */
export const MAX_CART_LINES = ORDER_LIMITS.maxLines;

export interface CartState {
  lines: CartLine[];
}

export type CartAction =
  | { type: "add"; productId: ProductId; product: CartProductSnapshot; quantity: number }
  | { type: "setQuantity"; productId: ProductId; quantity: number }
  | { type: "remove"; productId: ProductId }
  | { type: "clear" }
  /** Replaces all lines: refreshed snapshots after the cart check, or a change made in another tab. */
  | { type: "replace"; lines: CartLine[] }
  /**
   * Cart check answer (FR-036): refreshes the snapshots of the checked lines from `current`,
   * applied to the lines as they are now, so a quantity changed meanwhile is kept.
   */
  | { type: "refresh"; checkedIds: readonly ProductId[]; current: readonly CurrentProduct[] }
  /** First read of the stored cart: stored lines first, plus any line added before it was read. */
  | { type: "hydrate"; lines: CartLine[] };

export const EMPTY_CART: CartState = { lines: [] };

/** Quantities are kept to whole hundredths, so repeated "+" on 1,07 never stores 1.0700000000000001. */
function roundQuantity(quantity: number): number {
  return toHundredths(quantity) / 100;
}

export type AddCheck = "ok" | "invalidQuantity" | "tooManyLines";

/**
 * Whether `add` would change the cart. The UI calls it first to show the right Serbian message:
 * BR-008 for an invalid quantity or a sum above 99999,99, the line limit for a 101st product.
 */
export function checkAdd(state: CartState, productId: ProductId, quantity: number): AddCheck {
  if (!isValidQuantity(quantity)) return "invalidQuantity";
  const existing = state.lines.find((line) => line.productId === productId);
  if (existing) {
    return toHundredths(existing.quantity) + toHundredths(quantity) > toHundredths(MAX_QUANTITY)
      ? "invalidQuantity"
      : "ok";
  }
  return state.lines.length >= MAX_CART_LINES ? "tooManyLines" : "ok";
}

/** Rejected changes leave the state unchanged; the UI shows the message beside the field. */
export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "add": {
      if (checkAdd(state, action.productId, action.quantity) !== "ok") return state;
      const existing = state.lines.find((line) => line.productId === action.productId);
      if (!existing) {
        return {
          lines: [
            ...state.lines,
            { productId: action.productId, quantity: roundQuantity(action.quantity), product: action.product },
          ],
        };
      }
      // FR-033: adding a product already in the cart adds to its line instead of making a second one.
      return {
        lines: state.lines.map((line) =>
          line.productId === action.productId
            ? { ...line, quantity: roundQuantity(line.quantity + action.quantity), product: action.product }
            : line,
        ),
      };
    }
    case "setQuantity":
      if (!isValidQuantity(roundQuantity(action.quantity))) return state;
      return {
        lines: state.lines.map((line) =>
          line.productId === action.productId ? { ...line, quantity: roundQuantity(action.quantity) } : line,
        ),
      };
    case "remove":
      return { lines: state.lines.filter((line) => line.productId !== action.productId) };
    case "clear":
      return EMPTY_CART;
    case "replace":
      return { lines: action.lines };
    case "refresh": {
      const checked = new Set(action.checkedIds);
      const { nextLines } = reconcileCart(
        state.lines.filter((line) => checked.has(line.productId)),
        action.current,
      );
      const refreshed = new Map(nextLines.map((line) => [line.productId, line]));
      return { lines: state.lines.map((line) => refreshed.get(line.productId) ?? line) };
    }
    case "hydrate": {
      const stored = new Set(action.lines.map((line) => line.productId));
      const early = state.lines.filter((line) => !stored.has(line.productId));
      return { lines: [...action.lines, ...early].slice(0, MAX_CART_LINES) };
    }
  }
}

/** FR-037: the header shows the number of lines (distinct products), not the sum of quantities. */
export function cartCount(state: CartState): number {
  return state.lines.length;
}
