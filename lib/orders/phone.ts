/**
 * FR-043: a Serbian number written as 0 followed by 8 to 10 digits, or with +381 or 00381 and no
 * leading 0, becomes "+381" followed by the digits. Spaces and "/", "-", "." are ignored. Anything
 * else returns null (the form shows the "Telefon" message).
 */
// Spaces (also the no-break space of copied numbers), "/", "-" and "."; never line breaks.
const SEPARATORS = /[ \u00A0/.-]/g;
const NATIONAL = /^0([1-9]\d{7,9})$/;
const INTERNATIONAL = /^(?:\+381|00381)([1-9]\d{7,9})$/;

export function normalisePhone(input: string): string | null {
  const compact = input.replace(SEPARATORS, "");
  const match = NATIONAL.exec(compact) ?? INTERNATIONAL.exec(compact);
  return match ? `+381${match[1]}` : null;
}
