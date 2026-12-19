import "server-only";
import { placeholderProducts } from "@/data/placeholder";
import type { ProductId } from "@/lib/catalog/types";
import type { CurrentProduct } from "@/lib/cart/types";

/**
 * Current data of the products in a cart (FR-036, ADR-004): only the fields the cart needs, and only
 * published products, so a product in "Nacrt" or deleted is simply absent. Until the Phase 9 data
 * swap it reads the bundled placeholder catalogue (every placeholder product is published);
 * afterwards one Local API `find` with `id in`, `overrideAccess: false` and an explicit `select`.
 */
export async function getCartSnapshot(ids: readonly ProductId[]): Promise<CurrentProduct[]> {
  const wanted = new Set(ids);
  return placeholderProducts
    .filter((product) => wanted.has(product.id))
    .map(({ id, sku, slug, name, brand, unit, packaging, price, quantityStep, outOfStock }) => ({
      id,
      sku,
      slug,
      name,
      brand,
      unit,
      packaging,
      price,
      quantityStep,
      outOfStock,
    }));
}
