import { brandKey } from "./brand";
import { DEFAULT_SORT, SORT_KEYS, type ListParams, type SortKey } from "./types";

/**
 * The only gate from the URL to the list engine (FR-003, NFR-036, ADR-008.1). Anything that does
 * not parse is dropped and the default is used, so a bad link still shows a list (HTTP 200).
 * Phase 3 adds the injection-string tests and wires the pages to it.
 */

export const MAX_PAGE = 1000;
export const MAX_QUERY_CHARS = 100;
export const MAX_PRICE = 10_000_000;
export const MAX_BRANDS = 20;
export const MAX_BRAND_KEY_CHARS = 100;

export const DEFAULT_LIST_PARAMS: ListParams = {
  page: 1,
  sort: DEFAULT_SORT,
  onlyAvailable: false,
  priceFrom: null,
  priceTo: null,
  brands: [],
  q: "",
};

/** What a Next.js page receives as `searchParams`, or a `URLSearchParams`. */
export type RawSearchParams = URLSearchParams | Record<string, string | string[] | undefined>;

function allValues(raw: RawSearchParams, name: string): string[] {
  if (raw instanceof URLSearchParams) return raw.getAll(name);
  const value = raw[name];
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}

function firstValue(raw: RawSearchParams, name: string): string {
  return (allValues(raw, name)[0] ?? "").trim();
}

function parseWholeNumber(text: string, min: number, max: number): number | null {
  if (!/^\d{1,9}$/.test(text)) return null;
  const value = Number(text);
  return value >= min && value <= max ? value : null;
}

function parseSort(text: string): SortKey {
  return (SORT_KEYS as readonly string[]).includes(text) ? (text as SortKey) : DEFAULT_SORT;
}

/** `brend=ceresit,knauf` and `brend=ceresit&brend=knauf` parse the same; empty values are ignored. */
function parseBrands(raw: RawSearchParams): string[] {
  const keys = allValues(raw, "brend")
    .flatMap((value) => value.split(","))
    .map((key) => brandKey(key.slice(0, MAX_BRAND_KEY_CHARS)))
    .filter(Boolean);
  return [...new Set(keys)].slice(0, MAX_BRANDS);
}

export function parseListParams(raw: RawSearchParams): ListParams {
  return {
    page: parseWholeNumber(firstValue(raw, "strana"), 1, MAX_PAGE) ?? 1,
    sort: parseSort(firstValue(raw, "sort")),
    onlyAvailable: firstValue(raw, "dostupno") === "1",
    priceFrom: parseWholeNumber(firstValue(raw, "cenaOd"), 0, MAX_PRICE),
    priceTo: parseWholeNumber(firstValue(raw, "cenaDo"), 0, MAX_PRICE),
    brands: parseBrands(raw),
    // Cut by code points, so an emoji at the limit is not split into half a character.
    q: Array.from(firstValue(raw, "q")).slice(0, MAX_QUERY_CHARS).join("").trim(),
  };
}

/**
 * The query string for `params`, without default values, so equal lists have equal URLs.
 * `strana` is written only for pages after the first. `q` is written only when `keepQuery`
 * is set (the search page); on a category page the search lives in `/pretraga`.
 */
export function serialiseListParams(params: ListParams, options: { keepQuery?: boolean } = {}): string {
  const search = new URLSearchParams();
  if (options.keepQuery && params.q !== "") search.set("q", params.q);
  if (params.sort !== DEFAULT_SORT) search.set("sort", params.sort);
  if (params.onlyAvailable) search.set("dostupno", "1");
  if (params.priceFrom !== null) search.set("cenaOd", String(params.priceFrom));
  if (params.priceTo !== null) search.set("cenaDo", String(params.priceTo));
  if (params.brands.length > 0) search.set("brend", params.brands.join(","));
  if (params.page > 1) search.set("strana", String(params.page));
  // URLSearchParams encodes "," as %2C; the FR-003 format is a plain comma.
  return search.toString().replace(/%2C/g, ",");
}

/** The URL of a list page: `basePath` plus the query of `serialiseListParams`, if any. */
export function listUrl(basePath: string, params: ListParams, options: { keepQuery?: boolean } = {}): string {
  const query = serialiseListParams(params, options);
  return query === "" ? basePath : `${basePath}?${query}`;
}

/** Any change of a filter or of the sort order returns to page 1 (FR-004). */
export function changeListParams(params: ListParams, change: Partial<Omit<ListParams, "page">>): ListParams {
  return { ...params, ...change, page: 1 };
}

/** "Resetuj filtere": no filters, default sort, page 1; a search query stays (FR-009). */
export function resetListParams(params: ListParams): ListParams {
  return { ...DEFAULT_LIST_PARAMS, q: params.q };
}

/** True when any filter or a non-default sort is set: such pages are `noindex, follow` (FR-102). */
export function hasFiltersOrSort(params: ListParams): boolean {
  return (
    params.sort !== DEFAULT_SORT ||
    params.onlyAvailable ||
    params.priceFrom !== null ||
    params.priceTo !== null ||
    params.brands.length > 0
  );
}
