/**
 * URL slugs in Serbian Latin without diacritics (FR-110). Unlike search keys, đ becomes "dj"
 * here, the usual way to write it in a web address ("djubrivo", not "dubrivo").
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/đ/g, "dj")
    .normalize("NFD")
    .replace(/\p{Mn}/gu, "")
    .replace(/×/g, "x")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export type UniqueSlugOptions = {
  /** Used when nothing usable remains of the text (default "proizvod"). */
  fallback?: string;
  /** The slug field's maxLength: the base is cut at a hyphen so "-NN" still fits. */
  maxLength?: number;
};

/** Room kept for a "-NN" suffix when the base is cut to the field's limit. */
const SUFFIX_ROOM = 4;

/** Cuts a slug to `limit` characters at a hyphen, so no word is split. */
function cutSlug(slug: string, limit: number): string {
  if (slug.length <= limit) return slug;
  const cut = slug.slice(0, limit);
  const lastHyphen = cut.lastIndexOf("-");
  return (lastHyphen > 0 ? cut.slice(0, lastHyphen) : cut).replace(/-+$/, "");
}

/**
 * The slug of `text`, with "-2", "-3" … added while it is taken (FR-110). Slugs are compared
 * in lower case, because a slug is unique regardless of letter case (BR-011).
 */
export function uniqueSlug(text: string, isTaken: (slug: string) => boolean, options: UniqueSlugOptions = {}): string {
  const { fallback = "proizvod", maxLength } = options;
  const full = slugify(text) || fallback;
  const base = maxLength === undefined ? full : cutSlug(full, maxLength - SUFFIX_ROOM);
  if (!isTaken(base)) return base;
  for (let suffix = 2; ; suffix++) {
    const candidate = `${base}-${suffix}`;
    if (!isTaken(candidate)) return candidate;
  }
}
