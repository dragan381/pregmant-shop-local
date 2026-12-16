import type { PackageQtyUnit, Unit } from "@/lib/catalog/types";

/** One placeholder product as written by hand; `buildProducts` derives ids, slugs and images. */
export interface ProductSeed {
  sku: string;
  name: string;
  unit: Unit;
  price: number;
  brand?: string;
  packaging?: string;
  packageQty?: number;
  packageQtyUnit?: PackageQtyUnit;
  oldPrice?: number;
  outOfStock?: boolean;
  /** No photo, to exercise the placeholder image of FR-014. */
  noImage?: boolean;
  /** Extra photos after the category photo (gallery). */
  extraImages?: number;
  /** An explicit slug instead of the one built from the full name. */
  slug?: string;
  minQuantity?: number;
  quantityStep?: number;
  specs?: readonly (readonly [label: string, value: string])[];
}
