import type { GlobalConfig } from "payload";
import { mapEmbedSrc } from "../../lib/settings/map";
import { anyone, isStaff } from "../access";
import { ADMIN_GROUPS } from "../fields/shared";

const MAX_TRUST_ITEM_LENGTH = 40;

function httpsLink(value: string | null | undefined): true | string {
  if (!value) return true;
  try {
    return new URL(value).protocol === "https:" ? true : "Nalepite link koji počinje sa https://.";
  } catch {
    return "Nalepite link koji počinje sa https://.";
  }
}

/**
 * Site-wide texts and company data the Editor maintains (FR-097, ADR-005), shaped like
 * `lib/settings/types.ts` `SiteSettings`. Defaults are the requirement texts of FR-055 and FR-106.
 * Tabs only group the form; the stored data is flat.
 */
export const SiteSettings: GlobalConfig = {
  slug: "siteSettings",
  label: "Podešavanja sajta",
  admin: { group: ADMIN_GROUPS.settings, hideAPIURL: true },
  access: { read: anyone, update: isStaff },
  fields: [
    {
      type: "tabs",
      tabs: [
        {
          label: "Kontakt",
          fields: [
            {
              name: "phone",
              type: "text",
              label: "Telefon",
              required: true,
              maxLength: 30,
              admin: { description: "Prikazuje se u zaglavlju, podnožju i na stranici Kontakt, npr. +381 11 123 4567." },
            },
            {
              name: "email",
              type: "email",
              label: "Email",
              required: true,
              admin: { description: "Javna adresa za kupce; prikazuje se u podnožju i na stranici Kontakt." },
            },
            {
              name: "shopAddress",
              type: "text",
              label: "Adresa prodavnice",
              maxLength: 200,
              admin: { description: "Gde kupci preuzimaju robu." },
            },
            {
              name: "workingHours",
              type: "text",
              label: "Radno vreme",
              localized: true,
              maxLength: 100,
              admin: { description: "Npr. „Pon–pet 7–17, sub 7–14”." },
            },
            {
              name: "mapUrl",
              type: "text",
              label: "Link ka mapi",
              validate: httpsLink,
              admin: { description: "Link iz Google mapa (Podeli → Kopiraj link)." },
            },
            {
              name: "mapEmbedUrl",
              type: "textarea",
              label: "Mapa na stranici Kontakt",
              validate: (value: string | null | undefined) =>
                !value || mapEmbedSrc(value) !== null
                  ? true
                  : "Nalepite kod iz Google mapa: Podeli → Ugradi mapu → Kopiraj HTML.",
              admin: {
                description:
                  "Iz Google mapa: Podeli → Ugradi mapu → Kopiraj HTML, pa nalepite ceo kod. Ako ostane prazno, mapa se ne prikazuje.",
              },
            },
          ],
        },
        {
          label: "Podaci o firmi",
          description: "Prikazuju se u podnožju svake stranice, kako zakon zahteva.",
          fields: [
            {
              name: "companyName",
              type: "text",
              label: "Naziv firme",
              required: true,
              maxLength: 120,
              admin: { description: "Pun naziv iz APR-a, npr. „PREGMAT d.o.o.”." },
            },
            {
              name: "seatAddress",
              type: "text",
              label: "Sedište firme",
              maxLength: 200,
              admin: { description: "Adresa sedišta iz APR-a (može se razlikovati od adrese prodavnice)." },
            },
            {
              name: "companyRegNo",
              type: "text",
              label: "Matični broj",
              maxLength: 20,
              admin: { description: "Matični broj firme (8 cifara)." },
            },
            {
              name: "pib",
              type: "text",
              label: "PIB",
              maxLength: 20,
              admin: { description: "Poreski identifikacioni broj (9 cifara)." },
            },
          ],
        },
        {
          label: "Početna strana",
          fields: [
            {
              name: "heroTitle",
              type: "text",
              label: "Glavni naslov",
              required: true,
              localized: true,
              maxLength: 100,
              admin: { description: "Veliki naslov na vrhu početne strane." },
            },
            {
              name: "heroSubtitle",
              type: "text",
              label: "Podnaslov",
              localized: true,
              maxLength: 200,
              admin: { description: "Jedna rečenica ispod glavnog naslova." },
            },
            {
              name: "trustBar",
              type: "array",
              label: "Traka sa porukama",
              labels: { singular: "Poruka", plural: "Poruke" },
              maxRows: 4,
              admin: {
                description: `3 ili 4 kratke poruke ispod zaglavlja (do ${MAX_TRUST_ITEM_LENGTH} znakova). Sa manje od 3 traka se ne prikazuje.`,
              },
              fields: [
                {
                  name: "text",
                  type: "text",
                  label: "Poruka",
                  required: true,
                  localized: true,
                  maxLength: MAX_TRUST_ITEM_LENGTH,
                  admin: { description: "Npr. „Dostava na gradilište”." },
                },
              ],
            },
          ],
        },
        {
          label: "Zahtev za porudžbinu",
          description: "Tekstovi na stranici sa formularom za zahtev.",
          fields: [
            {
              name: "paymentText",
              type: "textarea",
              label: "Načini plaćanja",
              localized: true,
              defaultValue: "Plaćanje pouzećem ili uplatom na račun.",
              admin: { description: "Prikazuje se na stranici zahteva, npr. „Plaćanje pouzećem ili uplatom na račun.”" },
            },
            {
              name: "deliveryText",
              type: "textarea",
              label: "Dostava i preuzimanje",
              localized: true,
              defaultValue: "Isporuka i njena cena se dogovaraju telefonom za svaku porudžbinu.",
              admin: { description: "Uslovi dostave i preuzimanja na stranici zahteva." },
            },
            {
              name: "pickupOffered",
              type: "checkbox",
              label: "Nudimo preuzimanje u prodavnici",
              defaultValue: true,
              admin: { description: "Ako je uključeno, kupac u formularu bira dostavu ili preuzimanje." },
            },
            {
              name: "submitLabel",
              type: "text",
              label: "Tekst dugmeta za slanje",
              localized: true,
              maxLength: 60,
              defaultValue: "Pošalji zahtev za porudžbinu",
              admin: { description: "Tekst na dugmetu kojim kupac šalje zahtev." },
            },
            {
              name: "submitNote",
              type: "textarea",
              label: "Napomena iznad dugmeta",
              localized: true,
              defaultValue:
                "Ovo je neobavezujući zahtev. Kontaktiraćemo vas radi dogovora o ceni, količini i isporuci. Ništa se ne plaća u ovom koraku.",
              admin: { description: "Kratka napomena direktno iznad dugmeta za slanje." },
            },
          ],
        },
      ],
    },
  ],
};
