import { z } from "../zod";
import { UNITS, type ProductId } from "@/lib/catalog/types";
import { ORDER_LIMITS } from "@/lib/orders/limits";
import { priceLines } from "./priceLines";
import { reconcileCart, type LineStatus } from "./reconcileCart";
import type { CartLine, CurrentProduct } from "./types";

/**
 * Client side of the cart check (FR-036, ADR-004): the URL of `/zahtev/provera`, the parsing of its
 * answer, and the marks shown on the cart rows. Pure, so drawer and `/zahtev` share it.
 */

export const CART_CHECK_PATH = "/zahtev/provera";
export const MAX_CHECK_IDS = ORDER_LIMITS.maxLines;
export const PRODUCT_ID_PATTERN = /^\d{1,20}$/;

/** `/zahtev/provera?ids=1,2,3`; ids are numeric (ADR-008.1), so no escaping is needed. */
export function cartCheckUrl(ids: readonly ProductId[]): string {
  return `${CART_CHECK_PATH}?ids=${ids.join(",")}`;
}

/**
 * The `ids` query value: empty → no ids; otherwise 1 to 100 numeric ids separated by commas,
 * duplicates removed. Anything else is null (400 from the route).
 */
export function parseCartCheckIds(raw: string | null): ProductId[] | null {
  if (raw === null || raw === "") return [];
  if (raw.length > MAX_CHECK_IDS * 21) return null;
  const parsed = z.array(z.string().regex(PRODUCT_ID_PATTERN)).max(MAX_CHECK_IDS).safeParse(raw.split(","));
  return parsed.success ? [...new Set(parsed.data)] : null;
}

const currentProductSchema = z.object({
  id: z.string().regex(PRODUCT_ID_PATTERN),
  sku: z.string(),
  slug: z.string(),
  name: z.string(),
  brand: z.string().nullable(),
  unit: z.enum(UNITS),
  packaging: z.string().nullable(),
  price: z.number().int().min(0),
  quantityStep: z.number().positive().nullable(),
  outOfStock: z.boolean(),
});

/** The route's answer, or null when it is not the expected shape (treated as a failed check). */
export function parseCartCheckResponse(body: unknown): CurrentProduct[] | null {
  const parsed = z.array(currentProductSchema).max(MAX_CHECK_IDS).safeParse(body);
  return parsed.success ? parsed.data : null;
}

export interface LineMark {
  status: Exclude<LineStatus, "ok">;
  /** The price before the change, for "priceChanged". */
  previousPrice: number | null;
}

/** Marked lines that stay out of the "Okvirni iznos" and block submitting (FR-036, FR-130). */
export function isExcluded(mark: LineMark | undefined): boolean {
  return mark !== undefined && mark.status !== "priceChanged";
}

/**
 * Marks after a check of `checkedIds` against the lines as they were before the refresh. A price
 * notice stays for the rest of the visit even when a later check finds the (now stored) price
 * unchanged; a line that is fine again loses its other marks.
 */
export function mergeCheckMarks(
  previous: ReadonlyMap<ProductId, LineMark>,
  lines: readonly CartLine[],
  checkedIds: readonly ProductId[],
  current: readonly CurrentProduct[],
): Map<ProductId, LineMark> {
  const checked = new Set(checkedIds);
  const { lines: reconciled } = reconcileCart(
    lines.filter((line) => checked.has(line.productId)),
    current,
  );
  const next = new Map(previous);
  for (const line of reconciled) {
    if (line.status !== "ok") {
      next.set(line.productId, { status: line.status, previousPrice: line.previousPrice });
    } else if (next.get(line.productId)?.status !== "priceChanged") {
      next.delete(line.productId);
    }
  }
  // Marks of removed lines are dropped, so a product added again starts clean.
  const inCart = new Set(lines.map((line) => line.productId));
  for (const id of next.keys()) if (!inCart.has(id)) next.delete(id);
  return next;
}

/** "Okvirni iznos" and line totals with the marks applied (BR-002, FR-036). */
export function priceCart(lines: readonly CartLine[], marks: ReadonlyMap<ProductId, LineMark>) {
  return priceLines(
    lines.map((line) => ({
      line,
      unitPrice: line.product.price,
      quantity: line.quantity,
      excluded: isExcluded(marks.get(line.productId)),
    })),
  );
}
