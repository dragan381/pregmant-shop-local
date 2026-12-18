/**
 * Serbian (Latin) system, validation and status texts quoted in the requirements. Keeping them
 * here keeps user-facing text out of logic, which a later Cyrillic or English version needs.
 */

// Quantities (BR-008)
export const invalidQuantity = "Unesite količinu veću od 0, sa najviše 2 decimale (npr. 2,5 ili 1200).";

// Cart line limit (ADR-008.5)
export const tooManyCartLines = "Zahtev može imati najviše 100 različitih proizvoda.";

// Brand (BR-022)
export const brandWithComma = "Brend ne sme da sadrži zarez.";
export const brandTooLong = "Brend može imati najviše 40 znakova.";

// Lists and search (FR-011, FR-031, FR-032)
export const noResults = "Nema proizvoda koji odgovaraju kriterijumima pretrage.";
export const resetFilters = "Resetuj filtere";
export const queryTooShort = "Unesite najmanje 2 znaka";
export const searchNotFound = "Niste našli? Pozovite nas";
export const noPromotions = "Trenutno nema proizvoda na akciji.";

/**
 * Serbian noun form after a number: 1, 21, 101 → `one`; 2–4, 22–24 → `few`; 0, 5–20, 25 → `many`.
 * The teens 11–14 take `many`.
 */
export function pluralSr(count: number, one: string, few: string, many: string): string {
  const lastTwo = Math.abs(count) % 100;
  const last = lastTwo % 10;
  if (lastTwo >= 11 && lastTwo <= 14) return many;
  if (last === 1) return one;
  if (last >= 2 && last <= 4) return few;
  return many;
}

/** "1 proizvod", "3 proizvoda", "30 proizvoda" (FR-001). */
export const productCount = (count: number): string =>
  `${count} ${pluralSr(count, "proizvod", "proizvoda", "proizvoda")}`;

/** Titles of list pages after the first (FR-102): "Izolacija – strana 2". */
export const pagedTitle = (title: string, page: number): string => (page > 1 ? `${title} – strana ${page}` : title);

export const searchTitle = (query: string): string => (query === "" ? "Pretraga" : `Pretraga: ${query}`);

// Adding to the request (FR-019)
export const addedToRequest = "Dodato u zahtev";

// Prices (FR-022: next to every displayed price on the product page)
export const priceIncludesVat = "cena sa PDV-om";

// Availability (BR-003, FR-017)
export const outOfStock = "Nema na stanju";
export const callForAvailability = "Pozovite za dostupnost";

// Cart check (FR-036)
export const productUnavailable = "Proizvod više nije dostupan";
export const priceChanged = (name: string, formattedPrice: string): string =>
  `Cena proizvoda ${name} je promenjena na ${formattedPrice}.`;

// Totals (BR-002, BR-020)
export const estimatedTotal = "Okvirni iznos";

// Order submission (FR-107, FR-126)
export const orderNotSent = "Zahtev nije poslat. Pokušajte ponovo ili nas pozovite.";
export const orderHasUnavailable = "Neki proizvodi više nisu dostupni. Uklonite ih i pošaljite zahtev ponovo.";
