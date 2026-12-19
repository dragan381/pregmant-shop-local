import { priceLines } from "@/lib/cart/priceLines";
import type { CurrentProduct } from "@/lib/cart/types";
import type { ConfirmedLine } from "./types";

export type PricedOrder =
  | { ok: true; lines: ConfirmedLine[]; total: number }
  | { ok: false; unavailableIds: string[] };

/**
 * Prices the requested lines from the server's own product data (never a client price). A line
 * whose product is missing (in "Nacrt" or deleted) or flagged "Nema na stanju" makes the whole
 * request unavailable (FR-126). The mock (Phase 5) and the real pipeline (Phase 10) share it.
 */
export function priceOrder(
  lines: readonly { productId: string; quantity: number }[],
  current: readonly CurrentProduct[],
): PricedOrder {
  const byId = new Map(current.map((product) => [product.id, product]));
  const unavailableIds = lines
    .filter((line) => {
      const product = byId.get(line.productId);
      return product === undefined || product.outOfStock;
    })
    .map((line) => line.productId);
  if (unavailableIds.length > 0) return { ok: false, unavailableIds };

  const priced = priceLines(
    lines.map((line) => {
      const product = byId.get(line.productId)!;
      return { unitPrice: product.price, quantity: line.quantity, product };
    }),
  );
  return {
    ok: true,
    total: priced.total,
    lines: priced.lines.map(({ product, quantity, lineTotal }) => ({
      productId: product.id,
      name: product.name,
      brand: product.brand,
      sku: product.sku,
      quantity,
      unit: product.unit,
      lineTotal,
    })),
  };
}
