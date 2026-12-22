import {
  APIError,
  ValidationError,
  type CollectionBeforeChangeHook,
  type CollectionBeforeDeleteHook,
  type PayloadRequest,
} from "payload";
import type { Category } from "../../payload-types";
import {
  categoryDeleteBlockedMessage,
  categoryHasChildren,
  categoryOwnParent,
  parentIsSubcategoryMessage,
} from "./messages";
import { resolveSlug } from "./slug";

/** A relationship value is an id, or the related document when it was read with depth. */
function relationId(value: Category["parent"] | undefined): number | null {
  if (value === null || value === undefined) return null;
  return typeof value === "object" ? value.id : value;
}

/**
 * FR-137: at most two levels. A parent must be a top-level category, never the category itself,
 * and a category that has subcategories cannot get a parent. The `parent` field's `filterOptions`
 * already hide wrong choices in the admin; this check also covers the API and the seed script.
 */
async function checkLevels(data: Partial<Category>, req: PayloadRequest, originalDoc: Category | undefined): Promise<void> {
  const parentId = relationId(data.parent !== undefined ? data.parent : originalDoc?.parent);
  if (parentId === null) return;

  const fail = (message: string): never => {
    throw new ValidationError({ collection: "categories", errors: [{ path: "parent", message }] }, req.t);
  };

  if (originalDoc !== undefined && parentId === originalDoc.id) fail(categoryOwnParent);

  const parent = await req.payload.findByID({
    collection: "categories",
    id: parentId,
    depth: 0,
    select: { name: true, parent: true },
    overrideAccess: true,
    disableErrors: true,
    req,
  });
  // A missing parent is reported by Payload's own relationship validation.
  if (parent !== null && relationId(parent.parent) !== null) fail(parentIsSubcategoryMessage(parent.name));

  if (originalDoc !== undefined) {
    const { totalDocs } = await req.payload.count({
      collection: "categories",
      where: { parent: { equals: originalDoc.id } },
      overrideAccess: true,
      req,
    });
    if (totalDocs > 0) fail(categoryHasChildren);
  }
}

/** FR-110 and FR-137 on every save of a category. */
export const prepareCategory: CollectionBeforeChangeHook<Category> = async ({ data, operation, originalDoc: given, req }) => {
  // On create Payload passes `{}`, or the source category of a duplicate, as `originalDoc`.
  const originalDoc = operation === "update" ? given : undefined;
  await checkLevels(data, req, originalDoc);
  // The slug is not localized: built only from the default (Serbian Latin) name (NFR-021).
  const { localization } = req.payload.config;
  if (localization && req.locale && req.locale !== localization.defaultLocale) return data;

  const name = data.name ?? originalDoc?.name;
  const slug = await resolveSlug({
    req,
    collection: "categories",
    typed: data.slug !== undefined ? data.slug : originalDoc?.slug,
    stored: originalDoc?.slug,
    source: typeof name === "string" ? name : undefined,
    id: originalDoc?.id,
  });
  if (slug !== undefined) data.slug = slug;
  return data;
};

/**
 * FR-111: a category with products or subcategories is not deleted. The product count includes
 * the products of its subcategories, so the Editor sees everything that blocks the delete.
 */
export const blockCategoryDelete: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const { docs: subcategories } = await req.payload.find({
    collection: "categories",
    where: { parent: { equals: id } },
    pagination: false,
    depth: 0,
    // Selecting only `slug` keeps the rows small; `id` always comes back.
    select: { slug: true },
    overrideAccess: true,
    req,
  });
  const { totalDocs: products } = await req.payload.count({
    collection: "products",
    where: { category: { in: [id, ...subcategories.map((sub) => sub.id)] } },
    overrideAccess: true,
    req,
  });
  if (products === 0 && subcategories.length === 0) return;

  const category = await req.payload.findByID({
    collection: "categories",
    id,
    depth: 0,
    select: { name: true },
    overrideAccess: true,
    req,
  });
  throw new APIError(categoryDeleteBlockedMessage(category.name, products, subcategories.length), 409, undefined, true);
};
