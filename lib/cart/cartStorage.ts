import { z } from "../zod";
import { isValidQuantity } from "@/lib/catalog/format";
import { UNITS } from "@/lib/catalog/types";
import { MAX_CART_LINES } from "./cartReducer";
import type { CartLine } from "./types";

/**
 * FR-035: the cart survives reloads for 30 days in the visitor's browser. Every visit saves the
 * cart again, so the 30 days count from the last visit. The stored value is versioned: a shape
 * change bumps STORAGE_VERSION and old carts are dropped rather than misread. An unreadable
 * envelope (other version, broken JSON) counts as an empty cart; a single unreadable line is
 * dropped and the other lines are kept, so one bad line never empties the cart.
 */

export const STORAGE_KEY = "pregmat.zahtev";
export const STORAGE_VERSION = 1;
export const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
/** A `savedAt` this far in the future was edited by hand (small clock differences are allowed). */
const MAX_CLOCK_SKEW_MS = 24 * 60 * 60 * 1000;

export type CartStorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

// Generous text limits: the copy is for display only and the cart check replaces it (FR-036).
const storedLineSchema = z.object({
  // Product ids are numeric, as the cart-check route accepts them (ADR-008.1).
  productId: z.string().regex(/^\d{1,20}$/),
  quantity: z.number().refine(isValidQuantity),
  product: z.object({
    sku: z.string().max(100),
    slug: z.string().max(500),
    name: z.string().max(1000),
    brand: z.string().max(100).nullable(),
    unit: z.enum(UNITS),
    packaging: z.string().max(500).nullable(),
    price: z.number().int().min(0),
    // Added in Phase 5; carts stored before have no step and get it from the cart check.
    quantityStep: z.number().positive().max(99999.99).nullable().default(null),
    imageUrl: z.string().max(2000).nullable(),
  }),
});

const envelopeSchema = z.object({
  version: z.literal(STORAGE_VERSION),
  savedAt: z.number().int(),
  lines: z.array(z.unknown()),
});

export function loadCart(storage: CartStorageLike, now: number): CartLine[] {
  let raw: string | null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return []; // Storage blocked (private mode, browser settings): behave as an empty cart.
  }
  if (raw === null) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }

  const envelope = envelopeSchema.safeParse(parsed);
  if (!envelope.success) return [];
  const { savedAt, lines } = envelope.data;
  if (now - savedAt > MAX_AGE_MS || savedAt - now > MAX_CLOCK_SKEW_MS) return [];

  const valid: CartLine[] = [];
  const seen = new Set<string>();
  for (const candidate of lines) {
    const line = storedLineSchema.safeParse(candidate);
    if (!line.success || seen.has(line.data.productId)) continue;
    seen.add(line.data.productId);
    valid.push(line.data);
    if (valid.length === MAX_CART_LINES) break;
  }
  return valid;
}

/** An empty cart removes the key instead of storing an empty list. */
export function saveCart(storage: CartStorageLike, lines: readonly CartLine[], now: number): void {
  try {
    if (lines.length === 0) {
      storage.removeItem(STORAGE_KEY);
      return;
    }
    storage.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, savedAt: now, lines }));
  } catch {
    // Quota exceeded or storage blocked: the cart still works for this visit.
  }
}
