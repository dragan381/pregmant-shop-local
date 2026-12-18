import { brandKey } from "./brand";
import { isOnPromotion } from "./promotion";
import { buildSearchText, isQueryTooShort, matchesWords, queryWords } from "./search";
import {
  PAGE_SIZE,
  type BrandOption,
  type CatalogCategory,
  type CatalogProduct,
  type CategoryId,
  type ListQuery,
  type ListResult,
  type SortKey,
} from "./types";

/**
 * The one list engine for category, search and promotion pages, on placeholder data and on
 * Payload data alike (ADR-001). Pure: the caller loads the products and categories.
 */

/**
 * Serbian Latin order: č and ć after c, dž and đ after d, lj and nj as letters (FR-007, spike S6).
 * Capitals first, so on an exact tie "Ceresit" wins over "ceresit" as a brand label.
 */
const collator = new Intl.Collator("sr-Latn", { caseFirst: "upper" });

export function compareNames(a: string, b: string): number {
  return collator.compare(a, b);
}

/** The category and its subcategories (at most two levels, FR-137, FR-138). */
export function categoryScope(categoryId: CategoryId, categories: readonly CatalogCategory[]): Set<CategoryId> {
  const scope = new Set<CategoryId>([categoryId]);
  for (const category of categories) {
    if (category.parentId === categoryId) scope.add(category.id);
  }
  return scope;
}

const sorters: Record<SortKey, (a: CatalogProduct, b: CatalogProduct) => number> = {
  "naziv-az": (a, b) => compareNames(a.name, b.name),
  "naziv-za": (a, b) => compareNames(b.name, a.name),
  "cena-rastuce": (a, b) => a.price - b.price || compareNames(a.name, b.name),
  "cena-opadajuce": (a, b) => b.price - a.price || compareNames(a.name, b.name),
};

function sortProducts(products: CatalogProduct[], sort: SortKey): CatalogProduct[] {
  // The šifra breaks the remaining ties (plain code-unit order, the same in every runtime), so
  // every page boundary is stable between requests.
  return products.sort((a, b) => sorters[sort](a, b) || (a.sku < b.sku ? -1 : a.sku > b.sku ? 1 : 0));
}

/** Spelling counts per brand key. */
function brandSpellings(products: readonly CatalogProduct[]): Map<string, Map<string, number>> {
  const spellingsByKey = new Map<string, Map<string, number>>();
  for (const product of products) {
    if (product.brand === null) continue;
    const key = brandKey(product.brand);
    const spellings = spellingsByKey.get(key) ?? new Map<string, number>();
    spellings.set(product.brand, (spellings.get(product.brand) ?? 0) + 1);
    spellingsByKey.set(key, spellings);
  }
  return spellingsByKey;
}

/** The most frequent spelling; on a tie the first in name order (FR-008). */
function preferredSpelling(spellings: Map<string, number>): string {
  return [...spellings].sort(([a, countA], [b, countB]) => countB - countA || compareNames(a, b))[0][0];
}

/**
 * FR-008: one option per brand key among `products`, in name order. A ticked brand that no longer
 * occurs after the filters stays listed with count 0. Ticked keys that match no product at all
 * are dropped, so text from the URL never becomes a label on the page.
 */
export function brandOptions(
  products: readonly CatalogProduct[],
  tickedKeys: readonly string[],
  allProducts: readonly CatalogProduct[],
): BrandOption[] {
  const spellingsByKey = brandSpellings(products);
  const options: BrandOption[] = [...spellingsByKey].map(([key, spellings]) => ({
    key,
    label: preferredSpelling(spellings),
    count: [...spellings.values()].reduce((sum, n) => sum + n, 0),
  }));

  const missing = tickedKeys.filter((key) => !spellingsByKey.has(key));
  if (missing.length > 0) {
    const everywhere = brandSpellings(allProducts);
    for (const key of missing) {
      const spellings = everywhere.get(key);
      if (spellings) options.push({ key, label: preferredSpelling(spellings), count: 0 });
    }
  }

  return options.sort((a, b) => compareNames(a.label, b.label));
}

export function applyListQuery(
  products: readonly CatalogProduct[],
  categories: readonly CatalogCategory[],
  query: ListQuery,
): ListResult {
  const queryTooShort = query.q !== "" && isQueryTooShort(query.q);
  let base: CatalogProduct[] = queryTooShort ? [] : [...products];

  if (query.categoryId !== null) {
    const scope = categoryScope(query.categoryId, categories);
    base = base.filter((product) => scope.has(product.categoryId));
  }

  if (query.onSaleOnly) base = base.filter(isOnPromotion);

  if (query.q !== "" && !queryTooShort) {
    const words = queryWords(query.q);
    base = base.filter((product) => matchesWords(buildSearchText(product), words));
  }

  const { onlyAvailable, priceFrom, priceTo } = query;
  if (onlyAvailable) base = base.filter((product) => !product.outOfStock);
  if (priceFrom !== null) base = base.filter((product) => product.price >= priceFrom);
  if (priceTo !== null) base = base.filter((product) => product.price <= priceTo);

  // Brand options are built before the brand filter, so ticking one brand keeps the others visible.
  const options = brandOptions(base, query.brands, products);

  let matching = base;
  // Only keys that belong to some product filter; an unknown key from a crafted URL is ignored.
  const ticked = new Set(options.map((option) => option.key).filter((key) => query.brands.includes(key)));
  if (ticked.size > 0) {
    matching = base.filter((product) => product.brand !== null && ticked.has(brandKey(product.brand)));
  }

  const sorted = sortProducts(matching, query.sort);
  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, query.page), pageCount);
  const start = (page - 1) * PAGE_SIZE;

  return {
    items: sorted.slice(start, start + PAGE_SIZE),
    total: sorted.length,
    page,
    pageCount,
    pageSize: PAGE_SIZE,
    brandOptions: options,
    queryTooShort,
  };
}
