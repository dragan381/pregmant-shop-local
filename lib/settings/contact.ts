/** Pure helpers for the contact data of the site settings (FR-058, FR-060). */

export const TRUST_BAR_MIN_ITEMS = 3;
export const TRUST_BAR_MAX_ITEMS = 4;
export const TRUST_BAR_MAX_LENGTH = 40;

/**
 * `tel:` link for a phone number as the Editor typed it: keeps a leading "+" and the digits. The
 * trunk "(0)" of "+381 (0)11 …" is dropped, because dialled after the country code it is a wrong
 * number. Returns null when no digits are left, so the UI shows no broken call link.
 */
export function telHref(phone: string): string | null {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\(\s*0\s*\)/g, "").replace(/\D/g, "");
  if (digits === "") return null;
  return `tel:${trimmed.startsWith("+") ? "+" : ""}${digits}`;
}

/**
 * The trust-bar items to show: blanks dropped, at most 4, and none at all while fewer than 3 are
 * set (FR-058). Length is enforced by the admin field; a longer item is still shown, never cut.
 */
export function visibleTrustItems(items: readonly string[]): string[] {
  const filled = items.map((item) => item.trim()).filter((item) => item !== "");
  if (filled.length < TRUST_BAR_MIN_ITEMS) return [];
  return filled.slice(0, TRUST_BAR_MAX_ITEMS);
}
