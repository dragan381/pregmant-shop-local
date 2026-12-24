import type { CollectionConfig } from "payload";
import { anyone, isStaff, nobody, nobodyField } from "../access";
import { restrictedEditor } from "../editor";
import { ADMIN_GROUPS } from "../fields/shared";

/**
 * The six fixed info and legal pages (FR-066, FR-099, FR-141, ADR-005). The seed creates them with
 * `overrideAccess`; nobody creates or deletes a page or changes its slug through the admin or the
 * API (requirements §3.1). The Editor edits the title, description and body.
 */
export const Pages: CollectionConfig = {
  slug: "pages",
  labels: { singular: "Stranica", plural: "Stranice" },
  defaultSort: "title",
  admin: {
    group: ADMIN_GROUPS.content,
    useAsTitle: "title",
    defaultColumns: ["title", "slug", "updatedAt"],
    description: "Informativne i pravne stranice sajta. Možete menjati naslov i tekst; adrese stranica su stalne.",
    hideAPIURL: true,
  },
  access: {
    read: anyone,
    create: nobody,
    update: isStaff,
    delete: nobody,
    // Earlier texts are for staff; without this key Payload lets any logged-in session read them,
    // including one that still owes its second-factor code (Phase 7.4 review MAJOR 2).
    readVersions: isStaff,
  },
  // FR-117: earlier texts stay available, e.g. to show which terms an order was submitted under.
  versions: { maxPerDoc: 10 },
  fields: [
    {
      name: "title",
      type: "text",
      label: "Naslov",
      required: true,
      localized: true,
      maxLength: 100,
      admin: { description: "Glavni naslov stranice; koristi se i kao naslov u pretraživaču." },
    },
    {
      name: "description",
      type: "textarea",
      label: "Opis za pretraživače",
      localized: true,
      maxLength: 160,
      admin: { description: "Opciono. Do 160 znakova; prikazuje se u rezultatima pretrage na Google-u." },
    },
    {
      name: "body",
      type: "richText",
      label: "Tekst",
      required: true,
      localized: true,
      editor: restrictedEditor,
    },
    {
      name: "slug",
      type: "text",
      label: "Adresa",
      required: true,
      unique: true,
      index: true,
      access: { update: nobodyField },
      admin: {
        position: "sidebar",
        readOnly: true,
        description: "Adresa stranice je stalna i ne može se menjati.",
      },
    },
  ],
};
