/** The alt field's maxLength (products `images.alt`). */
export const MAX_ALT_LENGTH = 200;

/**
 * FR-139: the alt text of image N (counted from 1) when the Editor left it empty: the full name
 * (BR-023) for the main image, "full name, slika N" for the others. Cut to the field's limit,
 * keeping the ", slika N" suffix, because a long name plus a brand can exceed it.
 */
export function defaultImageAlt(fullName: string, position: number): string {
  const suffix = position === 1 ? "" : `, slika ${position}`;
  const room = MAX_ALT_LENGTH - suffix.length;
  const name = fullName.length > room ? fullName.slice(0, room).trimEnd() : fullName;
  return `${name}${suffix}`;
}

/** Fills every empty alt text and keeps the ones that are filled in (FR-139). */
export function fillImageAlts<Row extends { alt?: string | null }>(rows: readonly Row[], fullName: string): Row[] {
  return rows.map((row, index) =>
    typeof row.alt === "string" && row.alt.trim() !== "" ? row : { ...row, alt: defaultImageAlt(fullName, index + 1) },
  );
}
