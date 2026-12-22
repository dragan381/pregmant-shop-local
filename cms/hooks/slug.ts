import { ValidationError, type FieldHook, type PayloadRequest, type Where } from "payload";
import { slugify, uniqueSlug } from "../../lib/catalog/slug";
import { slugTakenMessage } from "./messages";

type SlugCollection = "products" | "categories";

/** Per collection: the slug field's maxLength and the word used when the name gives no slug. */
const SLUG_RULES: Record<SlugCollection, { maxLength: number; fallback: string }> = {
  products: { maxLength: 200, fallback: "proizvod" },
  categories: { maxLength: 120, fallback: "kategorija" },
};

type ResolveSlugArgs = {
  req: PayloadRequest;
  collection: SlugCollection;
  /** The slug in the form (may be empty or untouched). */
  typed: unknown;
  /** The stored slug, when the record exists. */
  stored: string | null | undefined;
  /** What an empty slug is built from: the full name of a product (FR-140), a category name. */
  source: string | undefined;
  /** The record's own id on update, so it never collides with itself. */
  id: number | string | undefined;
};

const notSelf = (where: Where, id: number | string | undefined): Where =>
  id === undefined ? where : { and: [where, { id: { not_equals: id } }] };

/**
 * FR-110, BR-011: the slug to store. An unchanged slug is kept exactly as stored (even one an old
 * import wrote in another form), so a URL never moves when the name or another field changes. A typed slug is cleaned with `slugify` (lower case, no diacritics) and refused with a
 * Serbian message when another record has it. An empty slug is built from `source`, with "-2",
 * "-3" … added while taken. Returns `undefined` when there is nothing to build from yet (the
 * required-name validation then reports the real problem). The unique index stays the backstop
 * against two saves racing.
 */
export async function resolveSlug({ req, collection, typed, stored, source, id }: ResolveSlugArgs): Promise<string | undefined> {
  if (typeof stored === "string" && stored !== "" && typed === stored) return stored;
  const cleaned = typeof typed === "string" ? slugify(typed) : "";

  if (cleaned !== "") {
    if (cleaned === stored) return cleaned;
    const { docs } = await req.payload.find({
      collection,
      where: notSelf({ slug: { equals: cleaned } }, id),
      limit: 1,
      depth: 0,
      select: { name: true },
      overrideAccess: true,
      req,
    });
    const owner = docs[0];
    if (owner !== undefined) {
      throw new ValidationError(
        {
          collection,
          errors: [
            {
              path: "slug",
              message: slugTakenMessage(cleaned, String(owner.name), collection === "products" ? "product" : "category"),
            },
          ],
        },
        req.t,
      );
    }
    return cleaned;
  }

  if (source === undefined || source.trim() === "") return undefined;
  const rules = SLUG_RULES[collection];
  // The unsuffixed candidate tells which base to look up (it may be cut to the field's limit).
  const base = uniqueSlug(source, () => false, rules);
  // `like` is a case-insensitive "contains": one query returns the base and every "-N" variant.
  const { docs } = await req.payload.find({
    collection,
    where: notSelf({ slug: { like: base } }, id),
    pagination: false,
    depth: 0,
    select: { slug: true },
    overrideAccess: true,
    req,
  });
  const taken = new Set(docs.map((doc) => doc.slug).filter((slug): slug is string => typeof slug === "string"));
  return uniqueSlug(source, (candidate) => taken.has(candidate), rules);
}

/**
 * "Dupliraj" in the admin: Payload's default for a unique field appends " - Copy"; an empty slug is
 * rebuilt from the name with a number instead ("…-2").
 */
export const emptySlugOnDuplicate: FieldHook = () => null;
