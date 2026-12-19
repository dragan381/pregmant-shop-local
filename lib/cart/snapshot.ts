import type { CatalogProduct } from "@/lib/catalog/types";
import type { CartProductSnapshot } from "./types";

/** The display copy a cart line keeps of a product (see `CartProductSnapshot`). */
export function toCartSnapshot(product: CatalogProduct): CartProductSnapshot {
  return {
    sku: product.sku,
    slug: product.slug,
    name: product.name,
    brand: product.brand,
    unit: product.unit,
    packaging: product.packaging,
    price: product.price,
    quantityStep: product.quantityStep,
    imageUrl: product.images[0]?.url ?? null,
  };
}
