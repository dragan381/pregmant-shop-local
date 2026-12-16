import { normalise } from "./search";

/** Normalised words joined by single spaces and padded, so containment checks whole words. */
function wordText(text: string): string {
  return ` ${normalise(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean).join(" ")} `;
}

/**
 * BR-023: the name followed by the brand, unless there is no brand or the name already contains
 * it as whole words (compared under FR-030). Whole words, so brand "Bau" is still added to
 * "Baumit lepak". Used for alt texts, page titles and slugs (FR-139, FR-140, FR-110).
 */
export function fullName(name: string, brand: string | null): string {
  const trimmedName = name.trim();
  const trimmedBrand = brand?.trim() ?? "";
  if (trimmedBrand === "" || wordText(trimmedName).includes(wordText(trimmedBrand))) {
    return trimmedName;
  }
  return `${trimmedName} ${trimmedBrand}`;
}
