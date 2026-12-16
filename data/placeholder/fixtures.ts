import type { ProductSeed } from "./productSeed";

/**
 * Named products and categories that unit and E2E tests refer to (plan F6). The catalogue in
 * `products.ts` is built from these objects, and `placeholder.test.ts` asserts that they are
 * present with exactly these values, so a data edit cannot silently break a test scenario.
 */
export const FIXTURE_PRODUCTS = {
  /** US-003 quick add, US-005 reload */
  portlandCement: {
    sku: "CEM-001",
    name: "Portland cement 25 kg",
    unit: "kom",
    price: 850,
    packaging: "vreća 25 kg",
    packageQty: 25,
    packageQtyUnit: "kg",
  },
  /** US-004 product page, with an explicit slug */
  whiteCement: {
    sku: "CEM-002",
    name: "Beli cement 25 kg",
    unit: "kom",
    price: 1200,
    packaging: "vreća 25 kg",
    slug: "beli-cement-25kg",
    extraImages: 2,
    specs: [
      ["Klasa čvrstoće", "52,5 R"],
      ["Boja", "bela"],
      ["Potrošnja", "[PLACEHOLDER] prema nameni"],
    ],
  },
  /** US-003 decimal quantity: 2,5 m² × 1251 RSD = 3.128 RSD */
  ceramicTiles: {
    sku: "PLO-001",
    name: "Keramičke pločice 30×60",
    unit: "m²",
    price: 1251,
    packaging: "kutija = 1,44 m²",
    packageQty: 1.44,
    packageQtyUnit: "m²",
    quantityStep: 1.44,
  },
  /** US-004: sold per m² with a 6 m² package, so no second price */
  floorTilesPack: {
    sku: "PLO-002",
    name: "Podne pločice 20×120 imitacija drveta",
    unit: "m²",
    price: 1590,
    packaging: "pak = 6 m²",
    packageQty: 6,
    packageQtyUnit: "m²",
  },
  /** US-003 promotion: 900 RSD, old price 1.100 RSD */
  tileAdhesivePromo: {
    sku: "LEP-007",
    name: "Lepak za pločice",
    unit: "kom",
    price: 900,
    oldPrice: 1100,
    packaging: "vreća 5 kg",
  },
  /** US-004 unit price: 1.500 RSD / kom and 60 RSD / kg */
  tileAdhesive25: {
    sku: "LEP-008",
    name: "Lepak za pločice 25 kg",
    unit: "kom",
    price: 1500,
    packaging: "vreća 25 kg",
    packageQty: 25,
    packageQtyUnit: "kg",
  },
  /** US-001 brand and name search ("ceresit cm 11") */
  ceresitCm11: {
    sku: "LEP-001",
    name: "Lepak za pločice CM 11",
    brand: "Ceresit",
    unit: "kom",
    price: 1290,
    packaging: "vreća 25 kg",
    packageQty: 25,
    packageQtyUnit: "kg",
  },
  /** US-004: kom without a package quantity, so no second price */
  screws: {
    sku: "SIT-003",
    name: "Šrafovi 5×50 mm",
    unit: "kom",
    price: 6,
  },
  /** US-001 search without diacritics ("celicni cekic") */
  steelHammer: {
    sku: "SIT-002",
    name: "Čelični čekić 500 g",
    unit: "kom",
    price: 1250,
  },
  /** US-001 đ written as dj ("djubrivo") */
  fertiliser: {
    sku: "BAS-001",
    name: "Đubrivo NPK 25 kg",
    unit: "kom",
    price: 2890,
    packaging: "džak 25 kg",
    packageQty: 25,
    packageQtyUnit: "kg",
  },
} as const satisfies Record<string, ProductSeed>;

/** Category slugs with an exact product set (US-002). */
export const FIXTURE_CATEGORIES = {
  /** 24 products in total, 8 of them in the subcategory "Malteri" */
  cementAndMortars: "cement-i-malteri",
  mortars: "malteri",
  /** Exactly 3 "Ceresit", 1 "ceresit", 2 "Knauf", 2 without brand */
  adhesives: "lepkovi",
  /** Exactly 30 products: 24 on page 1, 6 on page 2 */
  thirtyProducts: "izolacija",
  /** Exactly "Cement …", "Čelični čekić …", "Šrafovi …" */
  sortTrio: "pribor-i-sitna-roba",
} as const;
