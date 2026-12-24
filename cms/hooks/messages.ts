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

/** NFR-042: the per-client login limit (HTTP 429). */
export const LOGIN_LIMITED = "Previše pokušaja prijave. Pokušajte ponovo za 10 minuta.";

/** NFR-040: content that is not JPG, PNG, WebP or PDF, whatever the file name says. */
export const UPLOAD_TYPE_REJECTED = "Ovaj fajl nije podržan. Dozvoljeni su JPG, PNG, WebP i PDF.";

/** NFR-040: images above 50 megapixels, refused before they are decoded. */
export const UPLOAD_TOO_MANY_PIXELS = "Slika je prevelika (najviše 50 megapiksela). Smanjite je i pokušajte ponovo.";

/** Phase 7.3 review MAJOR 3: "Zaboravljena lozinka" more than 5 times an hour (HTTP 429). */
export const FORGOT_PASSWORD_LIMITED = "Previše zahteva za novu lozinku. Pokušajte ponovo za sat vremena.";

/** NFR-055 (Phase 7.4): answers of the second-factor check at `/admin/potvrda`. */
export const TOTP_CODE_FORMAT = "Unesite šestocifreni kod iz aplikacije.";
export const TOTP_WRONG_CODE = "Kod nije tačan. Unesite šestocifreni kod koji aplikacija sada prikazuje.";
export const TOTP_CODE_USED = "Ovaj kod je već iskorišćen. Sačekajte da aplikacija prikaže novi kod.";
export const TOTP_LOCKED = "Previše pogrešnih kodova. Pokušajte ponovo za 10 minuta.";
export const TOTP_TOO_MANY_REQUESTS = "Previše pokušaja potvrde. Pokušajte ponovo za 10 minuta.";
export const TOTP_SESSION_EXPIRED = "Prijava je istekla. Prijavite se ponovo.";
export const TOTP_NOT_ENROLLED = "Za ovaj nalog drugi faktor nije podešen.";
export const TOTP_SECRET_UNREADABLE =
  "Drugi faktor trenutno ne može da se proveri. Developer treba ponovo da ga podesi (npm run seed -- totp).";
