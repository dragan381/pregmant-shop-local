import { formatPrice } from "@/lib/catalog/format";
import { fullName } from "@/lib/catalog/fullName";
import type { CatalogProduct } from "@/lib/catalog/types";
import { priceIncludesVat } from "@/lib/messages/sr";

/** A page title: a plain string gets the layout's "| PREGMAT" suffix; `absolute` is used as is. */
export type PageTitle = string | { absolute: string };

/**
 * FR-140: the owner's SEO title exactly as written (decision D9), else the full name of BR-023,
 * to which the layout template adds "| PREGMAT". A blank SEO title counts as empty.
 */
export function productTitle(product: Pick<CatalogProduct, "name" | "brand" | "seoTitle">): PageTitle {
  const seoTitle = product.seoTitle?.trim() ?? "";
  return seoTitle !== "" ? { absolute: seoTitle } : fullName(product.name, product.brand);
}

/** FR-100: the owner's SEO description, else one built from name, šifra and price. */
export function productDescription(
  product: Pick<CatalogProduct, "name" | "brand" | "sku" | "price" | "unit" | "seoDescription">,
): string {
  const seoDescription = product.seoDescription?.trim() ?? "";
  if (seoDescription !== "") return seoDescription;
  const name = fullName(product.name, product.brand);
  return `${name}, šifra ${product.sku}: ${formatPrice(product.price)} / ${product.unit}, ${priceIncludesVat}. Pošaljite zahtev za porudžbinu ili nas pozovite.`;
}
