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
