import type { CatalogCategory, CatalogProduct } from "@/lib/catalog/types";

let nextId = 1000;

/** A minimal valid product for unit tests; override only what the test is about. */
export function makeProduct(overrides: Partial<CatalogProduct> = {}): CatalogProduct {
  const id = String(nextId++);
  return {
    id,
    sku: `TST-${id}`,
    slug: `proizvod-${id}`,
    name: `Proizvod ${id}`,
    brand: null,
    categoryId: "1",
    unit: "kom",
    packaging: null,
    packageQty: null,
    packageQtyUnit: null,
    price: 100,
    oldPrice: null,
    outOfStock: false,
    description: "",
    specs: [],
    images: [],
    minQuantity: null,
    quantityStep: null,
    seoTitle: null,
    seoDescription: null,
    ...overrides,
  };
}

export function makeCategory(overrides: Partial<CatalogCategory> & Pick<CatalogCategory, "id">): CatalogCategory {
  return {
    slug: `kategorija-${overrides.id}`,
    name: `Kategorija ${overrides.id}`,
    parentId: null,
    description: "",
    image: null,
    icon: "tools",
    sortOrder: 0,
    ...overrides,
  };
}
