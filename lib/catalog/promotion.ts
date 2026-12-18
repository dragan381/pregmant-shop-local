import type { CatalogProduct } from "./types";

type PricedProduct = Pick<CatalogProduct, "price" | "oldPrice">;

/** BR-009: on promotion ("Akcija") exactly when the old price is greater than the price. */
export function isOnPromotion(product: PricedProduct): boolean {
  return product.oldPrice !== null && product.oldPrice > product.price;
}

/** The discount in whole RSD; 0 when the product is not on promotion. */
export function discountAmount(product: PricedProduct): number {
  return isOnPromotion(product) ? (product.oldPrice as number) - product.price : 0;
}

/**
 * FR-057 "largest discount" is read as the largest share of the old price (decision 2026-12-18):
 * an amount in RSD would favour expensive products. Compared by cross-multiplying whole numbers,
 * so no floating-point ratio decides the order. Ties: larger amount in RSD, then the šifra.
 */
export function compareByDiscount(a: Pick<CatalogProduct, "price" | "oldPrice" | "sku">, b: typeof a): number {
  const amountA = discountAmount(a);
  const amountB = discountAmount(b);
  const oldA = a.oldPrice ?? 1;
  const oldB = b.oldPrice ?? 1;
  const byShare = amountB * oldA - amountA * oldB;
  if (byShare !== 0) return byShare;
  if (amountA !== amountB) return amountB - amountA;
  return a.sku < b.sku ? -1 : a.sku > b.sku ? 1 : 0;
}

/** Products on promotion, largest discount first, at most `limit` (home section, FR-057). */
export function topPromotions<T extends Pick<CatalogProduct, "price" | "oldPrice" | "sku">>(
  products: readonly T[],
  limit: number,
): T[] {
  return products.filter(isOnPromotion).sort(compareByDiscount).slice(0, Math.max(0, limit));
}
