import type { CollectionConfig, Where } from "payload";
import { CATEGORY_ICONS, type CategoryIcon } from "../../lib/catalog/types";
import { anyone, isStaff } from "../access";
import { ADMIN_GROUPS, isTestDataField } from "../fields/shared";
import { blockCategoryDelete, prepareCategory } from "../hooks/categories";
import { emptySlugOnDuplicate } from "../hooks/slug";

const ICON_LABELS: Record<CategoryIcon, string> = {
  cement: "Cement",
  tile: "Pločice",
  insulation: "Izolacija",
  paint: "Boje",
  waterproofing: "Hidroizolacija",
  drywall: "Gips-ploče",
  plumbing: "Vodovod",
  electrical: "Elektro",
  tools: "Alat",
  garden: "Bašta",
};

/**
 * Categories and subcategories (FR-075, FR-137, at most two levels). Hooks check the levels, build
 * a missing slug and refuse to delete a category that still has products or subcategories
 * (FR-110, FR-111, FR-137).
 */
export const Categories: CollectionConfig = {
  slug: "categories",
  labels: { singular: "Kategorija", plural: "Kategorije" },
  defaultSort: "sortOrder",
  admin: {
    group: ADMIN_GROUPS.catalog,
    useAsTitle: "name",
    defaultColumns: ["name", "parent", "sortOrder"],
    listSearchableFields: ["name", "slug"],
    description: "Glavne kategorije i njihove podkategorije (najviše dva nivoa).",
    hideAPIURL: true,
  },
  hooks: {
    beforeChange: [prepareCategory],
    beforeDelete: [blockCategoryDelete],
  },
  access: {
    read: anyone,
    create: isStaff,
    update: isStaff,
    delete: isStaff,
  },
  fields: [
    {
      name: "name",
      type: "text",
      label: "Naziv",
      required: true,
      localized: true,
      maxLength: 100,
      admin: { description: "Naziv kategorije kako se prikazuje na sajtu." },
    },
    {
      name: "parent",
      type: "relationship",
      relationTo: "categories",
      label: "Nadređena kategorija",
      // Only top-level categories can be parents (FR-137), and never the category itself.
      filterOptions: ({ id }): Where => {
        const topLevel: Where = { parent: { exists: false } };
        return id === undefined ? topLevel : { and: [topLevel, { id: { not_equals: id } }] };
      },
      admin: {
        description: "Ostavite prazno za glavnu kategoriju. Podkategorija ne može imati svoje podkategorije.",
      },
    },
    {
      name: "description",
      type: "textarea",
      label: "Kratak opis",
      localized: true,
      maxLength: 500,
      admin: { description: "Jedna ili dve rečenice ispod naslova kategorije; pomažu i pretraživačima." },
    },
    {
      name: "image",
      type: "upload",
      relationTo: "media",
      label: "Slika",
      filterOptions: { mimeType: { contains: "image" } },
      admin: { description: "Opciono. Prikazuje se na početnoj strani. Preporučeno najmanje 1200 px na dužoj strani." },
    },
    {
      name: "icon",
      type: "select",
      label: "Ikonica",
      required: true,
      defaultValue: "tools",
      options: CATEGORY_ICONS.map((value) => ({ value, label: ICON_LABELS[value] })),
      admin: { description: "Prikazuje se umesto fotografije kada proizvod nema sliku." },
    },
    {
      name: "sortOrder",
      type: "number",
      label: "Redosled",
      defaultValue: 0,
      admin: { position: "sidebar", description: "Manji broj se prikazuje ranije." },
    },
    {
      name: "slug",
      type: "text",
      label: "Adresa (slug)",
      unique: true,
      index: true,
      maxLength: 120,
      hooks: { beforeDuplicate: [emptySlugOnDuplicate] },
      admin: {
        position: "sidebar",
        description: "Deo adrese stranice, npr. cement-i-malteri. Ostavite prazno i popuniće se iz naziva.",
      },
    },
    isTestDataField,
  ],
};
