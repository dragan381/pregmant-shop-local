import { NextResponse } from "next/server";
import { parseCartCheckIds } from "@/lib/cart/cartCheck";
import { withPrelaunchGuard } from "@/lib/security/prelaunchGuards";
import { getCartSnapshot } from "@/services/cartCheckService";

// Prices and the "Nema na stanju" flag must always be current (FR-036), so nothing is cached.
const NO_STORE = { "Cache-Control": "no-store" };

/**
 * GET /zahtev/provera?ids=1,2,3 — current data of the cart's products (ADR-004, plan §4).
 * Guarded directly too while the pre-launch protection is on (ADR-008.4).
 */
export const GET = withPrelaunchGuard(async (request: Request) => {
  const { searchParams } = new URL(request.url);
  const ids = parseCartCheckIds(searchParams.get("ids"));
  if (ids === null) {
    return NextResponse.json({ error: "invalid_ids" }, { status: 400, headers: NO_STORE });
  }
  const products = ids.length === 0 ? [] : await getCartSnapshot(ids);
  return NextResponse.json(products, { headers: NO_STORE });
});
