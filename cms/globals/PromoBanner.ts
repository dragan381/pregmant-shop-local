import type { GlobalConfig, TextFieldSingleValidation } from "payload";
import { text } from "payload/shared";
import { safeBannerHref } from "../../lib/settings/banner";
import { anyone, isStaff } from "../access";
import { ADMIN_GROUPS } from "../fields/shared";

/** Payload's text rules (maxLength) first, then FR-059: an active banner without a title would be an empty box. */
const validateTitle: TextFieldSingleValidation = async (value, options) => {
  const base = await text(value, options);
  if (base !== true) return base;
  const { active } = options.siblingData as { active?: boolean };
  return active && !value?.trim() ? "Upišite naslov da bi baner bio prikazan." : true;
};

/** The client-edited promo banner (FR-098, BR-010), shaped like `lib/settings/types.ts` `PromoBanner`. */
export const PromoBanner: GlobalConfig = {
  slug: "promoBanner",
  label: "Promo baner",
  admin: {
    group: ADMIN_GROUPS.content,
    description: "Baner na početnoj strani. Kada nije uključen ili mu je istekao datum, ne prikazuje se.",
    hideAPIURL: true,
  },
  access: { read: anyone, update: isStaff },
  fields: [
    { name: "active", type: "checkbox", label: "Prikaži baner", defaultValue: false },
    {
      name: "title",
      type: "text",
      label: "Naslov",
      localized: true,
      maxLength: 100,
      validate: validateTitle,
    },
    { name: "text", type: "textarea", label: "Tekst", localized: true, maxLength: 300 },
    {
      name: "image",
      type: "upload",
      relationTo: "media",
      label: "Slika",
      filterOptions: { mimeType: { contains: "image" } },
      admin: { description: "Opciono. Preporučeno najmanje 1200 px na dužoj strani." },
    },
    {
      name: "link",
      type: "text",
      label: "Link",
      validate: (value: string | null | undefined) =>
        !value || safeBannerHref(value) !== null
          ? true
          : "Upišite adresu na sajtu (npr. /akcije) ili link koji počinje sa https://.",
      admin: { description: "Opciono. Kuda vodi dugme „Pogledajte ponudu”, npr. /akcije." },
    },
    {
      name: "endDate",
      type: "date",
      label: "Prikazuj do (uključujući taj dan)",
      admin: {
        date: { pickerAppearance: "dayOnly", displayFormat: "dd.MM.yyyy" },
        description: "Opciono. Posle ovog dana baner se sam sakriva.",
      },
    },
  ],
};
