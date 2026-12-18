/**
 * Catalogue shapes shared by the placeholder loaders (phases 1-8) and the Payload loaders (phase 9 on).
 * Pure types only: no I/O, no framework imports (ADR-001).
 */

/** String ids, so that Payload numeric ids and placeholder ids look the same to the UI. */
export type ProductId = string;
export type CategoryId = string;

/** The unit a price applies to (FR-076). */
export const UNITS = ["kom", "kg", "m²", "m", "l", "pak"] as const;
export type Unit = (typeof UNITS)[number];

/** Unit of a package quantity, used for the unit price of FR-026. */
export const PACKAGE_QTY_UNITS = ["kg", "l", "m", "m²", "m³"] as const;
export type PackageQtyUnit = (typeof PACKAGE_QTY_UNITS)[number];

/** Keys the UI maps to an icon for the image placeholder (FR-014). */
export const CATEGORY_ICONS = [
  "cement",
  "tile",
  "insulation",
  "paint",
  "waterproofing",
  "drywall",
  "plumbing",
  "electrical",
  "tools",
  "garden",
] as const;
export type CategoryIcon = (typeof CATEGORY_ICONS)[number];

export interface CatalogImage {
  url: string;
  /** Empty means "use the product's full name" (FR-139). */
  alt: string;
  width: number;
  height: number;
}

export interface CatalogCategory {
  id: CategoryId;
  slug: string;
  name: string;
  /** At most two levels: a category with a parent never has children (FR-137). */
  parentId: CategoryId | null;
  description: string;
  image: CatalogImage | null;
  icon: CategoryIcon;
  sortOrder: number;
}

export interface CatalogSpec {
  label: string;
  value: string;
}

export interface CatalogProduct {
  id: ProductId;
  /** Šifra, unique regardless of letter case (BR-011). */
  sku: string;
  slug: string;
  name: string;
  /** Normalised under BR-022, or null when not filled in. */
  brand: string | null;
  categoryId: CategoryId;
  unit: Unit;
  /** Free text, for example "vreća 25 kg". */
  packaging: string | null;
  packageQty: number | null;
  packageQtyUnit: PackageQtyUnit | null;
  /** Whole RSD including PDV, per one unit (BR-001, BR-002). */
  price: number;
  /** Whole RSD; the product is on promotion when it is greater than the price (BR-009). */
  oldPrice: number | null;
  /** The owner's "Nema na stanju" switch; there is no stock quantity (BR-003). */
  outOfStock: boolean;
  /** Plain text until the rich-text serializer of Phase 9. */
  description: string;
  specs: CatalogSpec[];
  /** 0-8 images; the first is the main image. */
  images: CatalogImage[];
  /** Stored but never enforced (BR-008). */
  minQuantity: number | null;
  /** Stored; only sets the stepper increment (FR-016). */
  quantityStep: number | null;
  seoTitle: string | null;
  seoDescription: string | null;
}

/** URL values of the sort control (FR-007, FR-122). */
export const SORT_KEYS = ["naziv-az", "naziv-za", "cena-rastuce", "cena-opadajuce"] as const;
export type SortKey = (typeof SORT_KEYS)[number];
export const DEFAULT_SORT: SortKey = "naziv-az";

/** Products per list page, in grid and list view alike (FR-002). */
export const PAGE_SIZE = 24;

/** The parsed, validated list state of FR-003. Produced only by `parseListParams` from URLs. */
export interface ListParams {
  page: number;
  sort: SortKey;
  /** "Sakrij nedostupne" (FR-005). */
  onlyAvailable: boolean;
  priceFrom: number | null;
  priceTo: number | null;
  /** Brand keys of BR-022, in the order they were ticked. */
  brands: string[];
  /** Raw search text as typed (trimmed and length-limited); empty when not searching. */
  q: string;
}

export interface ListQuery extends ListParams {
  /** Limit to this category and its subcategories (FR-138); null lists every category. */
  categoryId: CategoryId | null;
  /**
   * Only products on promotion (BR-009), for `/akcije` (FR-114). Set by the page, never parsed
   * from the URL.
   */
  onSaleOnly?: boolean;
}

export interface BrandOption {
  key: string;
  /** Most frequent spelling; on a tie the first in name order (FR-008). */
  label: string;
  /** Products of this brand after the availability and price filters. */
  count: number;
}

export interface ListResult {
  items: CatalogProduct[];
  /** Products matching every filter, across all pages. */
  total: number;
  /** The page actually shown (a page beyond the last shows the last page). */
  page: number;
  pageCount: number;
  pageSize: number;
  brandOptions: BrandOption[];
  /** A search query with fewer than 2 characters: no results are listed (FR-031). */
  queryTooShort: boolean;
}
