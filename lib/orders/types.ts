import type { Unit } from "@/lib/catalog/types";
import type { OrderFieldErrors } from "./schema";

/** A line of the confirmation screen (FR-051), priced by the server (BR-002). */
export interface ConfirmedLine {
  productId: string;
  name: string;
  brand: string | null;
  sku: string;
  quantity: number;
  unit: Unit;
  lineTotal: number;
}

/**
 * What `submitOrder` answers (plan §4). `number` is null for a honeypot submission (FR-044), which
 * shows the confirmation without a number and without lines.
 */
export type SubmitOrderResult =
  | { ok: true; number: string | null; lines: ConfirmedLine[]; total: number }
  | { ok: false; code: "validation"; fieldErrors: OrderFieldErrors }
  | { ok: false; code: "rate_limited" }
  | { ok: false; code: "unavailable"; productIds: string[] }
  | { ok: false; code: "server_error" };
