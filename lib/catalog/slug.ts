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

/**
 * The slug of `text`, with "-2", "-3" … added while it is taken (FR-110). Slugs are compared
 * in lower case, because a slug is unique regardless of letter case (BR-011).
 */
export function uniqueSlug(text: string, isTaken: (slug: string) => boolean): string {
  const base = slugify(text) || "proizvod";
  if (!isTaken(base)) return base;
  for (let suffix = 2; ; suffix++) {
    const candidate = `${base}-${suffix}`;
    if (!isTaken(candidate)) return candidate;
  }
}
