import type { CatalogProduct, ProductId } from "@/lib/catalog/types";

/**
 * What the cart remembers about a product when it is added, so rows render before the cart check
 * of FR-036 has answered. Prices here are display copies only: the server reloads every price
 * when a request is submitted (CLAUDE.md "Never trust client prices").
 */
export type CartProductSnapshot = Pick<
  CatalogProduct,
  "sku" | "slug" | "name" | "brand" | "unit" | "packaging" | "price" | "quantityStep"
> & {
  imageUrl: string | null;
};

export interface CartLine {
  productId: ProductId;
  /** BR-008: above 0, at most 99999,99, at most 2 decimals. */
  quantity: number;
  product: CartProductSnapshot;
}

/** The fields the cart check returns for each published product (ADR-004, FR-036). */
export type CurrentProduct = Pick<
  CatalogProduct,
  "id" | "sku" | "slug" | "name" | "brand" | "unit" | "packaging" | "price" | "quantityStep" | "outOfStock"
>;
