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

// Not-found page (FR-064): shared by `not-found.tsx` and the catch-all route for unknown addresses
export const notFoundTitle = "Stranica nije pronađena";
export const notFoundDescription = "Tražena stranica ne postoji. Pretražite proizvode ili izaberite kategoriju.";
export const notFoundText = "Adresa koju ste otvorili ne postoji ili proizvod više nije u ponudi.";

// Search page meta description (FR-100); fixed, because the query is visitor text
export const searchDescription = "Pretraga građevinskog materijala i alata po nazivu, šifri ili brendu.";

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

// Order submission (FR-045, FR-107, FR-126, FR-130, FR-051)
export const orderNotSent = "Zahtev nije poslat. Pokušajte ponovo ili nas pozovite.";
export const orderHasUnavailable = "Neki proizvodi više nisu dostupni. Uklonite ih i pošaljite zahtev ponovo.";
/** proxy.ts (NFR-041): a POST to the shop above 100 KB, or without a declared length. */
export const requestTooLarge = "Zahtev je prevelik.";
export const requestLengthRequired = "Zahtev nema navedenu veličinu.";
/** proxy.ts (FR-105): every request without the pre-launch credentials on a closed environment. */
export const prelaunchClosed = "Sajt je u pripremi.";
export const orderRateLimited = "Previše zahteva sa ove adrese. Pokušajte ponovo za 10 minuta ili nas pozovite.";
export const removeMarkedProducts = "Uklonite označene proizvode da biste poslali zahtev.";
export const orderReceived =
  "Vaš zahtev je primljen. Kontaktiraćemo vas radi dogovora o ceni, količini i isporuci.";

// Cart and request page (FR-034, FR-036, FR-038, FR-055)
export const emptyRequest = "Vaš zahtev je prazan";
export const pricesIncludeVat = "Cene su sa PDV-om";
export const notInTotal = "Nije uračunato u okvirni iznos.";
export const cartCheckFailed =
  "Cene trenutno nije moguće proveriti. Iznos je po cenama iz trenutka dodavanja; konačnu cenu potvrđujemo telefonom.";
export const removeFromRequest = (name: string): string => `Ukloni ${name} iz zahteva`;

// Request form (FR-039 to FR-043, BR-013, NFR-034, NFR-041)
export const orderForm = {
  nameRequired: "Unesite ime i prezime.",
  nameTooLong: "Ime i prezime može imati najviše 100 znakova.",
  phoneRequired: "Unesite broj telefona.",
  phoneInvalid: "Unesite ispravan broj telefona, npr. 064 123 4567 ili +381 64 123 4567.",
  addressRequired: "Unesite adresu dostave.",
  addressTooLong: "Adresa može imati najviše 200 znakova.",
  emailInvalid: "Unesite ispravnu email adresu, npr. ime@primer.rs.",
  emailTooLong: "Email adresa može imati najviše 254 znaka.",
  noteTooLong: "Napomena može imati najviše 1000 znakova.",
  companyNameRequired: "Unesite naziv firme.",
  companyNameTooLong: "Naziv firme može imati najviše 100 znakova.",
  pibInvalid: "PIB mora imati 9 cifara.",
  pibChecksumWarning: "Proverite PIB: kontrolna cifra se ne slaže. Zahtev možete poslati i ovako.",
  controlCharacters: "Polje sadrži nedozvoljene znakove.",
  deliveryMethodInvalid: "Izaberite način preuzimanja.",
  duplicateProduct: "Isti proizvod je naveden dva puta.",
  noLines: "Zahtev nema nijedan proizvod.",
  invalidRequest: "Zahtev nije ispravan. Osvežite stranicu i pokušajte ponovo.",
} as const;
