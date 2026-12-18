import { fullName } from "@/lib/catalog/fullName";
import type { CatalogProduct } from "@/lib/catalog/types";

/**
 * schema.org structured data for product and category pages (FR-101). Pure: the page passes the
 * site origin, so every URL in the data is absolute, as Google expects.
 */

export type JsonLdObject = Record<string, unknown>;

export interface BreadcrumbEntry {
  name: string;
  /** A site path such as "/kategorije/izolacija". */
  path: string;
}

const absolute = (siteUrl: string, path: string): string => new URL(path, siteUrl).toString();

/** BreadcrumbList from "Početna" to the current page; the caller lists the pages after home. */
export function breadcrumbJsonLd(siteUrl: string, entries: readonly BreadcrumbEntry[]): JsonLdObject {
  const all: BreadcrumbEntry[] = [{ name: "Početna", path: "/" }, ...entries];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: all.map((entry, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: entry.name,
      item: absolute(siteUrl, entry.path),
    })),
  };
}

/**
 * Product with one Offer: price in RSD including PDV (BR-001), availability OutOfStock only when
 * the owner flagged "Nema na stanju", otherwise InStock (FR-101 assumption); `brand` only when
 * filled in (US-017).
 */
export function productJsonLd(siteUrl: string, product: CatalogProduct, path: string): JsonLdObject {
  const data: JsonLdObject = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: fullName(product.name, product.brand),
    sku: product.sku,
    url: absolute(siteUrl, path),
  };
  if (product.images.length > 0) data.image = product.images.map((image) => absolute(siteUrl, image.url));
  const description = product.seoDescription?.trim() || product.description.trim();
  if (description !== "") data.description = description;
  if (product.brand !== null) data.brand = { "@type": "Brand", name: product.brand };
  data.offers = {
    "@type": "Offer",
    url: absolute(siteUrl, path),
    price: product.price,
    priceCurrency: "RSD",
    availability: product.outOfStock ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
  };
  return data;
}

/**
 * JSON for a `<script type="application/ld+json">` (NFR-037, ADR-008.2): `<` becomes `\u003c`, so
 * no text in the data (a product name with `</script>`) can close the tag; U+2028 and U+2029 are
 * escaped too. `JSON.parse` of the result equals the input.
 */
export function serializeJsonLd(data: JsonLdObject): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
