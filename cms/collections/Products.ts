import type { CollectionConfig } from "payload";
import { PACKAGE_QTY_UNITS, UNITS } from "../../lib/catalog/types";
import { MAX_BRAND_LENGTH } from "../../lib/catalog/brand";
import { isStaff, publishedOnly } from "../access";
import { restrictedEditor } from "../editor";
import { select, type SelectFieldSingleValidation } from "payload/shared";
import { ADMIN_GROUPS, isTestDataField, validateTwoDecimals, validateWholeRsd } from "../fields/shared";
import {
  cleanBrandValue,
  draftOnDuplicate,
  duplicateSku,
  MAX_SKU_LENGTH,
  prepareProduct,
  validateBrand,
} from "../hooks/products";
import { emptySlugOnDuplicate } from "../hooks/slug";

/** FR-026: a package quantity is only useful with its unit (the site divides the price by it). */
const validatePackageQtyUnit: SelectFieldSingleValidation = async (value, options) => {
  const base = await select(value, options);
  if (base !== true) return base;
  const { packageQty } = options.siblingData as { packageQty?: number | null };
  return packageQty != null && !value ? "Izaberite jedinicu za količinu u pakovanju." : true;
};

/** FR-079 hint, shown next to every product image field. */
export const IMAGE_HINT = "Preporučeno najmanje 1200 px na dužoj strani, beli ili neutralni fon.";

/**
 * Products (FR-076, ADR-005). No stock quantity: only the "Nema na stanju" switch (BR-003).
 * Customer texts are localizable with only sr-Latn active (NFR-021). `prepareProduct` derives the
 * šifra key, slug, search text and empty alt texts on every save (FR-077, FR-110, FR-139, ADR-005).
 */
export const Products: CollectionConfig = {
  slug: "products",
  labels: { singular: "Proizvod", plural: "Proizvodi" },
  defaultSort: "name",
  admin: {
    group: ADMIN_GROUPS.catalog,
    useAsTitle: "name",
    defaultColumns: ["name", "sku", "price", "unit", "outOfStock", "status"],
    listSearchableFields: ["name", "sku", "searchText"],
    pagination: { defaultLimit: 50 },
    // FR-080: the raw JSON view is a technical screen.
    hideAPIURL: true,
  },
  hooks: {
    beforeChange: [prepareProduct],
  },
  access: {
    read: publishedOnly,
    create: isStaff,
    update: isStaff,
    delete: isStaff,
  },
  fields: [
    {
      name: "sku",
      type: "text",
      label: "Šifra",
      required: true,
      maxLength: MAX_SKU_LENGTH,
      hooks: { beforeDuplicate: [duplicateSku] },
      admin: { description: "Ne menjajte šifru posle objave; slike i zahtevi se vezuju za nju." },
    },
    {
      name: "name",
      type: "text",
      label: "Naziv",
      required: true,
      localized: true,
      maxLength: 200,
      admin: { description: "Naziv proizvoda; model ili veličina su opcioni. Brend i pakovanje unesite u posebna polja." },
    },
    {
      name: "category",
      type: "relationship",
      relationTo: "categories",
      label: "Kategorija",
      required: true,
      index: true,
      admin: { description: "Kategorija ili podkategorija u kojoj se proizvod prikazuje." },
    },
    {
      name: "brand",
      type: "text",
      label: "Brend",
      maxLength: MAX_BRAND_LENGTH,
      hooks: { beforeValidate: [cleanBrandValue] },
      validate: validateBrand,
      admin: { description: "Opciono. Upišite brend uvek istim nazivom (npr. Ceresit), bez zareza." },
    },
    {
      type: "row",
      fields: [
        {
          name: "price",
          type: "number",
          label: "Cena (RSD)",
          required: true,
          min: 1,
          validate: validateWholeRsd,
          admin: { description: "Cena po jedinici mere, sa PDV-om. Obavezna je." },
        },
        {
          name: "unit",
          type: "select",
          label: "Jedinica mere",
          required: true,
          defaultValue: "kom",
          options: UNITS.map((value) => ({ value, label: value })),
          admin: { description: "Jedinica na koju se odnosi cena." },
        },
        {
          name: "oldPrice",
          type: "number",
          label: "Stara cena (RSD)",
          min: 1,
          validate: validateWholeRsd,
          admin: { description: "Opciono. Ako je veća od cene, proizvod se prikazuje kao akcija." },
        },
      ],
    },
    {
      name: "packaging",
      type: "text",
      label: "Pakovanje",
      localized: true,
      maxLength: 100,
      admin: { description: "Opciono, npr. „vreća 25 kg” ili „pak = 6 m²”." },
    },
    {
      type: "row",
      fields: [
        {
          name: "packageQty",
          type: "number",
          label: "Količina u pakovanju",
          // Positive (FR-084): the unit price of FR-026 divides by it.
          min: 0.01,
          validate: validateTwoDecimals,
          admin: { description: "Opciono, npr. 25 za vreću od 25 kg. Sajt tada prikazuje i cenu po kg, l ili m." },
        },
        {
          name: "packageQtyUnit",
          type: "select",
          label: "Jedinica količine u pakovanju",
          options: PACKAGE_QTY_UNITS.map((value) => ({ value, label: value })),
          validate: validatePackageQtyUnit,
          admin: { description: "Obavezna kada je upisana količina u pakovanju, npr. kg za vreću od 25 kg." },
        },
      ],
    },
    {
      name: "images",
      type: "array",
      label: "Slike",
      labels: { singular: "Slika", plural: "Slike" },
      maxRows: 8,
      admin: { description: `Do 8 slika; prva je glavna. ${IMAGE_HINT}` },
      fields: [
        {
          name: "image",
          type: "upload",
          relationTo: "media",
          label: "Slika",
          required: true,
          filterOptions: { mimeType: { contains: "image" } },
          admin: { description: IMAGE_HINT },
        },
        {
          name: "alt",
          type: "text",
          label: "Opis slike (alt)",
          localized: true,
          maxLength: 200,
          admin: { description: "Opciono. Ako ostane prazno, popunjava se nazivom proizvoda." },
        },
      ],
    },
    {
      name: "description",
      type: "richText",
      label: "Opis",
      localized: true,
      editor: restrictedEditor,
    },
    {
      name: "specs",
      type: "array",
      label: "Specifikacija",
      labels: { singular: "Red specifikacije", plural: "Specifikacija" },
      admin: { description: "Opciono, npr. „Potrošnja” i „4 kg/m²”." },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "label",
              type: "text",
              label: "Naziv",
              required: true,
              localized: true,
              maxLength: 100,
              admin: { description: "Npr. „Potrošnja”." },
            },
            {
              name: "value",
              type: "text",
              label: "Vrednost",
              required: true,
              localized: true,
              maxLength: 200,
              admin: { description: "Npr. „4 kg/m²”." },
            },
          ],
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "ean",
          type: "text",
          label: "Bar-kod (EAN)",
          maxLength: 14,
          admin: { description: "Opciono." },
        },
        {
          name: "minQuantity",
          type: "number",
          label: "Minimalna količina",
          min: 0,
          validate: validateTwoDecimals,
          admin: { description: "Za sada se ne prikazuje na sajtu." },
        },
        {
          name: "quantityStep",
          type: "number",
          label: "Korak količine",
          min: 0.01,
          validate: validateTwoDecimals,
          admin: { description: "Opciono. Za koliko dugme + povećava količinu, npr. 6 za pak od 6 m²." },
        },
      ],
    },
    {
      name: "seo",
      type: "group",
      label: "Pretraživači (SEO)",
      admin: { description: "Opciono. Ako ostane prazno, sajt koristi naziv i brend proizvoda." },
      fields: [
        {
          name: "title",
          type: "text",
          label: "SEO naslov",
          localized: true,
          maxLength: 70,
          admin: { description: "Ako ostane prazno: „naziv i brend | PREGMAT”." },
        },
        {
          name: "description",
          type: "textarea",
          label: "SEO opis",
          localized: true,
          maxLength: 160,
          admin: { description: "Kratak opis za Google, do 160 znakova." },
        },
      ],
    },
    {
      name: "status",
      type: "select",
      label: "Status",
      required: true,
      defaultValue: "objavljen",
      index: true,
      hooks: { beforeDuplicate: [draftOnDuplicate] },
      options: [
        { value: "objavljen", label: "Objavljen" },
        { value: "nacrt", label: "Nacrt" },
      ],
      admin: { position: "sidebar", description: "Proizvod u statusu „Nacrt” se ne prikazuje na sajtu." },
    },
    {
      name: "outOfStock",
      type: "checkbox",
      label: "Nema na stanju",
      defaultValue: false,
      admin: {
        position: "sidebar",
        description: "Uključite kada proizvoda nema. Proizvod ostaje na sajtu, a kupci vide „Pozovite za dostupnost”.",
      },
    },
    {
      name: "slug",
      type: "text",
      label: "Adresa (slug)",
      unique: true,
      index: true,
      maxLength: 200,
      hooks: { beforeDuplicate: [emptySlugOnDuplicate] },
      admin: { position: "sidebar", description: "Ostavite prazno: popuniće se iz naziva i brenda." },
    },
    // ADR-005: normalised name, brand and šifra for search (filled by `prepareProduct`).
    { name: "searchText", type: "text", index: true, admin: { hidden: true } },
    // BR-011: the šifra in lower case, unique, so "CEM-050" and "cem-050" collide (`prepareProduct`).
    { name: "skuKey", type: "text", unique: true, index: true, admin: { hidden: true } },
    isTestDataField,
  ],
};
