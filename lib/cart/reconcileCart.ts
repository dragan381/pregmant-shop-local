import { priceLines } from "./priceLines";
import type { CartLine, CurrentProduct } from "./types";

/**
 * FR-036: compare the stored cart with the current product data. The current name, brand and
 * price win; a flagged product is marked "Nema na stanju"; a product missing from `current`
 * (in "Nacrt" or deleted) is marked "Proizvod više nije dostupan". Marked lines stay in the cart
 * for the visitor to remove, but are left out of the "Okvirni iznos". Wired to the UI in Phase 5.
 */

export type LineStatus = "ok" | "priceChanged" | "outOfStock" | "unavailable";

export interface ReconciledLine extends CartLine {
  status: LineStatus;
  /** The stored price when the status is "priceChanged", otherwise null. */
  previousPrice: number | null;
  lineTotal: number;
}

export interface ReconciledCart {
  lines: ReconciledLine[];
  /** "Okvirni iznos": the sum of the lines that are neither flagged nor unavailable. */
  total: number;
  /** Cart lines with refreshed snapshots, to store so the price notice is not repeated. */
  nextLines: CartLine[];
}

function refreshLine(line: CartLine, current: CurrentProduct): CartLine {
  return {
    ...line,
    product: {
      ...line.product,
      sku: current.sku,
      slug: current.slug,
      name: current.name,
      brand: current.brand,
      unit: current.unit,
      packaging: current.packaging,
      price: current.price,
      quantityStep: current.quantityStep,
    },
  };
}

export function reconcileCart(lines: readonly CartLine[], current: readonly CurrentProduct[]): ReconciledCart {
  const byId = new Map(current.map((product) => [product.id, product]));

  const checked = lines.map((line) => {
    const product = byId.get(line.productId);
    if (!product) {
      return { line, stored: line, status: "unavailable" as const, previousPrice: null };
    }
    const refreshed = refreshLine(line, product);
    if (product.outOfStock) {
      // The stored price stays, so a price change still shows its notice once the flag is lifted.
      const stored = { ...refreshed, product: { ...refreshed.product, price: line.product.price } };
      return { line: refreshed, stored, status: "outOfStock" as const, previousPrice: null };
    }
    if (product.price !== line.product.price) {
      return { line: refreshed, stored: refreshed, status: "priceChanged" as const, previousPrice: line.product.price };
    }
    return { line: refreshed, stored: refreshed, status: "ok" as const, previousPrice: null };
  });

  const priced = priceLines(
    checked.map(({ line, status }) => ({
      unitPrice: line.product.price,
      quantity: line.quantity,
      excluded: status === "outOfStock" || status === "unavailable",
    })),
  );

  return {
    lines: checked.map(({ line, status, previousPrice }, index) => ({
      ...line,
      status,
      previousPrice,
      lineTotal: priced.lines[index].lineTotal,
    })),
    total: priced.total,
    nextLines: checked.map(({ stored }) => stored),
  };
}
