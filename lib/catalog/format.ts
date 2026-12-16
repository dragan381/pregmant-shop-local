import { invalidQuantity } from "@/lib/messages/sr";

/** BR-008: quantities are above 0 and at most 99999,99, with at most 2 decimals. */
export const MAX_QUANTITY = 99999.99;

/**
 * A quantity as a whole number of hundredths (2,5 → 250). All money maths runs on integers,
 * because 1251 × 2.5 in floating point is not reliably 3127.5 (BR-002).
 */
export function toHundredths(quantity: number): number {
  return Math.round(quantity * 100);
}

/** Whole numbers grouped with "." (1200 → "1.200"), independent of the runtime's ICU data. */
function groupThousands(value: number): string {
  const sign = value < 0 ? "-" : "";
  return sign + String(Math.abs(Math.trunc(value))).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** BR-018: "1.200 RSD". */
export function formatPrice(rsd: number): string {
  return `${groupThousands(rsd)} RSD`;
}

/** BR-021 number part: "," as decimal separator, no trailing zeros, no thousands separator. */
export function formatQuantityNumber(quantity: number): string {
  const hundredths = toHundredths(quantity);
  const whole = Math.trunc(hundredths / 100);
  const fraction = String(Math.abs(hundredths % 100)).padStart(2, "0").replace(/0+$/, "");
  return fraction === "" ? String(whole) : `${whole},${fraction}`;
}

/** BR-021: "2,5 m²", "1200 kom", "0,75 l". */
export function formatQuantity(quantity: number, unit: string): string {
  return `${formatQuantityNumber(quantity)} ${unit}`;
}

export type QuantityParse = { ok: true; value: number } | { ok: false; message: string };

// Digits, then optionally "," or "." and one or two digits. "1.200" (three digits after the
// separator) is rejected on purpose: it is ambiguous between 1,2 and 1200 (BR-008).
const QUANTITY_PATTERN = /^(\d{1,5})(?:[.,](\d{1,2}))?$/;

/** BR-008: parse a typed quantity; on failure the caller keeps the previous value. */
export function parseQuantity(input: string): QuantityParse {
  const match = QUANTITY_PATTERN.exec(input.trim());
  if (!match) return { ok: false, message: invalidQuantity };
  const hundredths = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  if (hundredths <= 0) return { ok: false, message: invalidQuantity };
  return { ok: true, value: hundredths / 100 };
}

/** True for a number BR-008 accepts (used for values that did not come from typed text). */
export function isValidQuantity(quantity: number): boolean {
  return (
    Number.isFinite(quantity) &&
    quantity > 0 &&
    quantity <= MAX_QUANTITY &&
    Math.abs(quantity * 100 - toHundredths(quantity)) < 1e-6
  );
}
