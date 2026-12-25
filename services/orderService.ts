"use server";

import "server-only";
import { priceOrder } from "@/lib/orders/confirmation";
import { isHoneypotFilled, makeOrderRequestSchema, toFieldErrors } from "@/lib/orders/schema";
import type { SubmitOrderResult } from "@/lib/orders/types";
import { currentRequestHasPrelaunchAccess } from "@/lib/security/prelaunchGuards";
import { getCartSnapshot } from "@/services/cartCheckService";
import { getSiteSettings } from "@/services/settingsService";

/**
 * MOCK until Phase 10: an obviously fake number, so it can never pass for a real order. Nothing is
 * deployed publicly before the closed preview of Phase 7b (plan Phase 5 risks).
 */
const MOCK_ORDER_NUMBER = "TEST-0001";

/**
 * The order Server Action (ADR-003, plan §4). Phase 5 mock: it validates with the shared schema and
 * prices from the server's data like the real pipeline, but stores nothing and sends nothing.
 * Phase 10 replaces the body (rate limit, transaction, order number, notification).
 */
export async function submitOrder(input: unknown): Promise<SubmitOrderResult> {
  // ADR-008.4: proxy.ts already answers 401 on a closed environment; this repeats the check here,
  // because a Server Action does not run the layouts. No new error code: the form shows FR-107.
  if (!(await currentRequestHasPrelaunchAccess())) return { ok: false, code: "server_error" };

  // FR-044: a bot gets the normal confirmation, without a number, and nothing is kept.
  if (isHoneypotFilled(input)) return { ok: true, number: null, lines: [], total: 0 };

  const settings = await getSiteSettings();
  const parsed = makeOrderRequestSchema({ pickupOffered: settings.pickupOffered }).safeParse(input);
  if (!parsed.success) {
    return { ok: false, code: "validation", fieldErrors: toFieldErrors(parsed.error) };
  }

  const { lines } = parsed.data;
  const priced = priceOrder(lines, await getCartSnapshot(lines.map((line) => line.productId)));
  if (!priced.ok) return { ok: false, code: "unavailable", productIds: priced.unavailableIds };

  return { ok: true, number: MOCK_ORDER_NUMBER, lines: priced.lines, total: priced.total };
}
