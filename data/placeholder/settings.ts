import type { SiteSettings } from "@/lib/settings/types";

/**
 * [PLACEHOLDER] Site settings for development and tests (FR-097). Every business detail is fake and
 * marked "[PLACEHOLDER" (BR-014); the client supplies the real company data before go-live (Dep-1).
 * The phone number (+381 11 000 0000), the example.com address and the `pb=PLACEHOLDER` map embed are
 * deliberately not real; the go-live scan (`check:live`, Phase 11c) must also flag them. Texts with a requirement default (FR-055,
 * FR-106) use that default.
 */
export const placeholderSettings: SiteSettings = {
  companyName: "[PLACEHOLDER] PREGMAT d.o.o.",
  seatAddress: "[PLACEHOLDER] Ulica i broj, 00000 Mesto",
  shopAddress: "[PLACEHOLDER] Ulica i broj, 00000 Mesto",
  companyRegNo: "[PLACEHOLDER] 00000000",
  pib: "[PLACEHOLDER] 000000000",
  phone: "+381 11 000 0000",
  email: "info@example.com",
  workingHours: "[PLACEHOLDER] Pon–pet 7–17, sub 7–14",
  trustBar: [
    "[PLACEHOLDER] Dostava na gradilište",
    "[PLACEHOLDER] Preuzimanje u prodavnici",
    "[PLACEHOLDER] Poručite i telefonom",
    "[PLACEHOLDER] Uslovi za izvođače",
  ],
  heroTitle: "[PLACEHOLDER] Građevinski materijal i alat na jednom mestu",
  heroSubtitle: "[PLACEHOLDER] Pošaljite zahtev online ili nas pozovite.",
  paymentText: "Plaćanje pouzećem ili uplatom na račun.",
  deliveryText: "Isporuka i njena cena se dogovaraju telefonom za svaku porudžbinu.",
  pickupOffered: true,
  submitLabel: "Pošalji zahtev za porudžbinu",
  submitNote:
    "Ovo je neobavezujući zahtev. Kontaktiraćemo vas radi dogovora o ceni, količini i isporuci. Ništa se ne plaća u ovom koraku.",
  mapUrl: "",
  // A deliberately broken embed (Google shows an error in the frame): it lets "Prikaži mapu" be
  // tested before the client sends the real "Podeli → Ugradi mapu" code. `check:live` must flag it.
  mapEmbedUrl: "https://www.google.com/maps/embed?pb=PLACEHOLDER",
};
