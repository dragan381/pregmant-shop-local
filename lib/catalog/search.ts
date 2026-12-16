/**
 * Search normalisation (FR-029 to FR-031). The same `normalise` builds the stored `searchText`
 * (ADR-005) and the query words, so both sides always agree.
 */

export const MIN_QUERY_LENGTH = 2;

/**
 * Lower case, without diacritics, with đ, dj and d treated as one letter (FR-030).
 * đ has no Unicode decomposition, so it is mapped by hand; "dj" is folded to "d" so that
 * "djubrivo", "dubrivo" and "Đubrivo" all meet. "×" becomes "x" because people type "30x60".
 * NFKD also turns "m²" into "m2" and the one-character ǉ, ǌ, ǆ into lj, nj, dž.
 */
export function normalise(text: string): string {
  return text
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFKD")
    .replace(/\p{Mn}/gu, "")
    .replace(/dj/g, "d")
    .replace(/×/g, "x");
}

/** The words of a query, normalised; punctuation inside a word (as in "cem-001") is kept. */
export function queryWords(query: string): string[] {
  return normalise(query).split(/\s+/).filter(Boolean);
}

export function isQueryTooShort(query: string): boolean {
  return query.trim().length < MIN_QUERY_LENGTH;
}

/** The normalised text a product is searched in: name, brand and šifra (FR-029). */
export function buildSearchText(product: { name: string; brand: string | null; sku: string }): string {
  return normalise([product.name, product.brand ?? "", product.sku].join(" ").replace(/\s+/g, " ").trim());
}

/**
 * Every word must occur in the search text, in any order (FR-029). Plain substring matching,
 * so "%", "_" and "\" are matched literally (NFR-036).
 */
export function matchesWords(searchText: string, words: readonly string[]): boolean {
  return words.every((word) => searchText.includes(word));
}
