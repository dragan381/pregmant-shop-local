import { toHundredths } from "./format";
import type { CatalogProduct, PackageQtyUnit } from "./types";

export interface UnitPrice {
  price: number;
  unit: PackageQtyUnit;
}

/**
 * FR-026 (Zakon o trgovini): for products sold per kom or pak with a package quantity, the price
 * per one package unit, rounded half up to whole RSD. Products sold per kg, l, m or m² get none.
 */
export function unitPrice(
  product: Pick<CatalogProduct, "unit" | "price" | "packageQty" | "packageQtyUnit">,
): UnitPrice | null {
  const { unit, price, packageQty, packageQtyUnit } = product;
  if (unit !== "kom" && unit !== "pak") return null;
  if (packageQty === null || packageQtyUnit === null) return null;

  const quantityHundredths = toHundredths(packageQty);
  if (quantityHundredths <= 0) return null;

  // price ÷ (q/100) = price·100 ÷ q; adding half the divisor before flooring rounds half up.
  const divisor = quantityHundredths;
  const rounded = Math.floor((price * 100 * 2 + divisor) / (divisor * 2));
  return { price: rounded, unit: packageQtyUnit };
}
