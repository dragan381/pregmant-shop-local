// A client import would ship the whole catalogue (and, from Phase 9, Payload) to the browser.
import "server-only";
import { placeholderCategories, placeholderProducts } from "@/data/placeholder";
import { applyListQuery, compareNames } from "@/lib/catalog/listQuery";
import { isOnPromotion } from "@/lib/catalog/promotion";
import type { CatalogCategory, CatalogProduct, ListQuery, ListResult } from "@/lib/catalog/types";

/**
 * The only way the UI gets catalogue data (ADR-001). Until the Phase 9 data swap the loaders
 * read the bundled placeholder catalogue; afterwards only these function bodies change (a Local
 * API `find` of published products with an explicit `select`). All list logic stays in the pure
 * `lib/catalog` engine, so it behaves the same on both data sources. Call from the server only.
 */

/** All categories, in the owner's sort order (FR-075). */
export async function getCategories(): Promise<CatalogCategory[]> {
  return [...placeholderCategories].sort((a, b) => a.sortOrder - b.sortOrder || compareNames(a.name, b.name));
}

/** Top-level categories only (home grid FR-056, header menu FR-061). */
export async function getTopLevelCategories(): Promise<CatalogCategory[]> {
  return (await getCategories()).filter((category) => category.parentId === null);
}

/** Slugs are unique regardless of letter case (BR-011). */
export async function getCategoryBySlug(slug: string): Promise<CatalogCategory | null> {
  const wanted = slug.toLowerCase();
  return placeholderCategories.find((category) => category.slug === wanted) ?? null;
}

export async function listProducts(query: ListQuery): Promise<ListResult> {
  return applyListQuery(placeholderProducts, placeholderCategories, query);
}

export async function getProductBySlug(slug: string): Promise<CatalogProduct | null> {
  const wanted = slug.toLowerCase();
  return placeholderProducts.find((product) => product.slug === wanted) ?? null;
}

/** Products on promotion (BR-009) in name order; `limit` caps the home-page section. */
export async function getPromotions(limit?: number): Promise<CatalogProduct[]> {
  const promoted = placeholderProducts
    .filter(isOnPromotion)
    .sort((a, b) => compareNames(a.name, b.name));
  return limit === undefined ? promoted : promoted.slice(0, limit);
}

/**
 * Every product, for the old single-page home that still filters on the client.
 * @deprecated Temporary: removed with the old home in Phases 3-4, when lists use `listProducts`.
 */
export async function getAllProducts(): Promise<CatalogProduct[]> {
  return [...placeholderProducts];
}
