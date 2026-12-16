import type { CatalogProduct } from "./types";

/** BR-009: on promotion ("Akcija") exactly when the old price is greater than the price. */
export function isOnPromotion(product: Pick<CatalogProduct, "price" | "oldPrice">): boolean {
  return product.oldPrice !== null && product.oldPrice > product.price;
}
