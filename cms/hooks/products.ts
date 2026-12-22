import {
  ValidationError,
  type CollectionBeforeChangeHook,
  type FieldHook,
  type PayloadRequest,
  type TextFieldSingleValidation,
} from "payload";
import { text } from "payload/shared";
import { cleanBrand, validateBrand as checkBrand } from "../../lib/catalog/brand";
import { fullName } from "../../lib/catalog/fullName";
import { fillImageAlts } from "../../lib/catalog/imageAlt";
import { buildSearchText } from "../../lib/catalog/search";
import type { Product } from "../../payload-types";
import { duplicateSkuMessage } from "./messages";
import { resolveSlug } from "./slug";

/** The šifra field's maxLength (Products.ts). */
export const MAX_SKU_LENGTH = 40;
const COPY_SUFFIX = "-KOPIJA";

/** BR-022: trimmed, runs of spaces reduced to one, empty stored as no brand. */
export const cleanBrandValue: FieldHook<Product, string | null | undefined> = ({ value }) =>
  typeof value === "string" ? cleanBrand(value) : value;

/** Payload's text rules (maxLength) first, then BR-022 ("Brend ne sme da sadrži zarez."). */
export const validateBrand: TextFieldSingleValidation = async (value, options) => {
  const base = await text(value, options);
  if (base !== true) return base;
  const result = checkBrand(value);
  return result.ok ? true : result.message;
};

const asText = (value: unknown): string | undefined => (typeof value === "string" ? value : undefined);

/** The lower-case keys of every product whose šifra key contains `fragment`. */
async function skuKeysLike(req: PayloadRequest, fragment: string): Promise<Set<string>> {
  const { docs } = await req.payload.find({
    collection: "products",
    where: { skuKey: { like: fragment } },
    pagination: false,
    depth: 0,
    select: { skuKey: true },
    overrideAccess: true,
    req,
  });
  return new Set(docs.map((doc) => doc.skuKey).filter((key): key is string => typeof key === "string"));
}

/**
 * "Dupliraj" in the admin copies every field, so the copy's šifra gets the first free "-KOPIJA",
 * "-KOPIJA-2" … (else FR-077 refuses the copy before the Editor can change it), cut so it stays
 * within the field's 40 characters. The slug: `emptySlugOnDuplicate`; the status: `draftOnDuplicate`.
 */
export const duplicateSku: FieldHook<Product, string | null | undefined> = async ({ value, req }) => {
  if (typeof value !== "string" || value.trim() === "") return value;
  const source = value.trim();
  const taken = await skuKeysLike(req, COPY_SUFFIX.toLowerCase());
  for (let n = 1; ; n++) {
    const suffix = n === 1 ? COPY_SUFFIX : `${COPY_SUFFIX}-${n}`;
    const candidate = `${source.slice(0, MAX_SKU_LENGTH - suffix.length)}${suffix}`;
    if (!taken.has(candidate.toLowerCase())) return candidate;
  }
};

/** A copy starts as "Nacrt", so an unfinished copy never shows on the site (FR-109). */
export const draftOnDuplicate: FieldHook<Product, string | null | undefined> = () => "nacrt";

/**
 * FR-077, BR-011: the šifra is stored trimmed and its lower-case `skuKey` is always derived from it
 * (a `skuKey` sent by a client is overwritten), so the unique index keeps protecting BR-011. The
 * lookup names the product that already has the šifra; two saves racing past it are caught by the
 * unique index, which reports on the hidden key field (accepted at one Editor).
 */
async function applySku(data: Partial<Product>, req: PayloadRequest, stored: Product | undefined): Promise<void> {
  if (data.sku !== undefined) {
    const trimmed = asText(data.sku)?.trim();
    if (trimmed !== undefined) data.sku = trimmed;
  }
  const sku = asText(data.sku ?? stored?.sku);
  if (sku === undefined || sku === "") {
    delete data.skuKey;
    return;
  }
  data.skuKey = sku.toLowerCase();
  if (data.skuKey === stored?.skuKey) return;

  const { docs } = await req.payload.find({
    collection: "products",
    where: { and: [{ skuKey: { equals: data.skuKey } }, ...(stored ? [{ id: { not_equals: stored.id } }] : [])] },
    limit: 1,
    depth: 0,
    select: { name: true, sku: true },
    overrideAccess: true,
    req,
  });
  const existing = docs[0];
  if (existing !== undefined) {
    throw new ValidationError(
      { collection: "products", errors: [{ path: "sku", message: duplicateSkuMessage(sku, existing) }] },
      req.t,
    );
  }
}

/** The derived fields are not localized and follow the default (Serbian Latin) texts. */
function isDefaultLocale(req: PayloadRequest): boolean {
  const { localization } = req.payload.config;
  const defaultLocale = localization ? localization.defaultLocale : undefined;
  return req.locale === undefined || req.locale === null || req.locale === defaultLocale;
}

/**
 * Derived product fields, on every save in the admin, through the API and from the seed script:
 * šifra key (FR-077), slug from the full name (FR-110, FR-140), search text (ADR-005) and empty
 * image alt texts (FR-139). A partial update (for example only "Nema na stanju" from a bulk edit)
 * sends only some fields, so values are read from the incoming data first, then from the stored
 * product.
 *
 * Second language (NFR-021): `slug` and `searchText` are not localized, so they are built only
 * from the default locale's name; a save in another locale leaves them alone. With
 * `locale: 'all'` localized fields arrive as objects and are skipped the same way.
 */
export const prepareProduct: CollectionBeforeChangeHook<Product> = async ({ data, operation, originalDoc, req }) => {
  // On create Payload passes `{}`, or the source product of a duplicate, as `originalDoc`.
  const stored = operation === "update" ? originalDoc : undefined;
  await applySku(data, req, stored);
  if (!isDefaultLocale(req)) return data;

  const name = asText(data.name ?? stored?.name);
  const sku = asText(data.sku ?? stored?.sku);
  const brand = data.brand !== undefined ? data.brand : (stored?.brand ?? null);
  const full = name !== undefined ? fullName(name, brand ?? null) : undefined;

  const slug = await resolveSlug({
    req,
    collection: "products",
    typed: data.slug !== undefined ? data.slug : stored?.slug,
    stored: stored?.slug,
    source: full,
    id: stored?.id,
  });
  if (slug !== undefined) data.slug = slug;

  if (name !== undefined && sku !== undefined) {
    data.searchText = buildSearchText({ name, brand: brand ?? null, sku });
  }

  if (full !== undefined && Array.isArray(data.images)) {
    data.images = fillImageAlts(data.images, full);
  }

  return data;
};
