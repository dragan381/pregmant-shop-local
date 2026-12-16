import { toHundredths } from "@/lib/catalog/format";

/**
 * BR-002: line total = price × quantity, rounded half up to whole RSD; the "Okvirni iznos" is the
 * sum of the line totals. Integer maths only: 1251 RSD × 2,5 = 312750 hundredths → 3.128 RSD.
 * The same function prices the cart (Phase 5) and the stored order on the server (Phase 10).
 */
export function lineTotal(unitPrice: number, quantity: number): number {
  const totalHundredths = unitPrice * toHundredths(quantity);
  return Math.floor((totalHundredths + 50) / 100);
}

export interface PriceableLine {
  unitPrice: number;
  quantity: number;
  /** Marked lines (FR-036: "Nema na stanju", no longer available) stay out of the total. */
  excluded?: boolean;
}

export function priceLines<T extends PriceableLine>(
  lines: readonly T[],
): { lines: (T & { lineTotal: number })[]; total: number } {
  const priced = lines.map((line) => ({ ...line, lineTotal: lineTotal(line.unitPrice, line.quantity) }));
  const total = priced.reduce((sum, line) => (line.excluded ? sum : sum + line.lineTotal), 0);
  return { lines: priced, total };
}
