import { pluralSr, productCount } from "../../lib/messages/sr";

/**
 * Serbian admin messages of the catalogue hooks (FR-077, FR-110, FR-111, FR-137). Pure, so the
 * wording and the plural forms are unit-tested without a database.
 */

/** FR-077: names the product that already has the šifra. */
export function duplicateSkuMessage(sku: string, existing: { name: string; sku: string }): string {
  return `Šifra ${sku} već postoji kod proizvoda „${existing.name}” (šifra ${existing.sku}). Upišite drugu šifru.`;
}

/** A slug the Editor typed is taken; a generated one gets a number instead (FR-110). */
export function slugTakenMessage(slug: string, ownerName: string, kind: "product" | "category"): string {
  const owner = kind === "product" ? "proizvod" : "kategorija";
  return `Adresa „${slug}” je već zauzeta (${owner} „${ownerName}”). Upišite drugu ili ostavite polje prazno.`;
}

/** FR-137 */
export const categoryOwnParent = "Kategorija ne može biti sama sebi nadređena.";

export function parentIsSubcategoryMessage(parentName: string): string {
  return `„${parentName}” je već podkategorija. Izaberite glavnu kategoriju; dozvoljena su najviše dva nivoa.`;
}

export const categoryHasChildren =
  "Ova kategorija ima podkategorije, pa ne može postati podkategorija. Dozvoljena su najviše dva nivoa.";

const subcategoryCount = (count: number): string =>
  `${count} ${pluralSr(count, "podkategoriju", "podkategorije", "podkategorija")}`;

/**
 * FR-111: why a category cannot be deleted. `products` counts the products of the category and of
 * its subcategories; both reasons are named when both apply.
 */
export function categoryDeleteBlockedMessage(name: string, products: number, subcategories: number): string {
  const start = `Kategorija „${name}” ne može da se obriše jer`;
  if (products > 0 && subcategories > 0) {
    return `${start} sadrži ${productCount(products)} i ${subcategoryCount(subcategories)}. Prvo premestite ili obrišite proizvode i podkategorije.`;
  }
  if (products > 0) {
    return `${start} sadrži ${productCount(products)}. Prvo premestite proizvode u drugu kategoriju ili ih obrišite.`;
  }
  return `${start} ima ${subcategoryCount(subcategories)}. Prvo premestite ili obrišite podkategorije.`;
}
