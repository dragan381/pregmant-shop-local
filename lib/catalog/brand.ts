import { brandTooLong, brandWithComma } from "@/lib/messages/sr";
import { normalise } from "./search";

/** BR-022 */
export const MAX_BRAND_LENGTH = 40;

/** Trimmed, with runs of spaces reduced to one; empty becomes null. */
export function cleanBrand(input: string | null | undefined): string | null {
  const cleaned = (input ?? "").replace(/\s+/g, " ").trim();
  return cleaned === "" ? null : cleaned;
}

export type BrandValidation = { ok: true; value: string | null } | { ok: false; message: string };

/** The admin and the seed script store a brand only through this check (BR-022). */
export function validateBrand(input: string | null | undefined): BrandValidation {
  const value = cleanBrand(input);
  if (value === null) return { ok: true, value: null };
  if (value.includes(",")) return { ok: false, message: brandWithComma };
  if (value.length > MAX_BRAND_LENGTH) return { ok: false, message: brandTooLong };
  return { ok: true, value };
}

/**
 * Two brands are one brand when their keys are equal (BR-022). The key is also the value in the
 * `brend` URL parameter (FR-003), which is why brands may not contain a comma.
 */
export function brandKey(brand: string): string {
  return normalise(cleanBrand(brand) ?? "");
}
