import { cleanBrand } from "@/lib/catalog/brand";
import { fullName } from "@/lib/catalog/fullName";
import { uniqueSlug } from "@/lib/catalog/slug";
import type { CatalogImage, CatalogProduct, PackageQtyUnit } from "@/lib/catalog/types";
import { CATEGORY_IMAGE_KEYS, categoryIdBySlug, placeholderImage, type PlaceholderImageKey } from "./categories";
import { FIXTURE_PRODUCTS as F } from "./fixtures";
import type { ProductSeed } from "./productSeed";

/**
 * [PLACEHOLDER] Deterministic catalogue of 140 products for development and tests (C-10).
 * Names are fake but realistic; every description is marked "[PLACEHOLDER" (BR-014).
 * Edge cases are set by hand: no photo, "Nema na stanju", on promotion, very long names,
 * every unit, package quantities, quantity steps above 1, brand spellings and duplicates.
 * Ids are stable: each category owns a block of 100 ids (ID_BLOCKS) and a product's id is its
 * block plus its position, so append new products at the end of their category's list. Stable
 * ids matter because carts stored in the browser refer to them (FR-035).
 */

const ID_BLOCKS: Record<string, number> = {
  "cement-i-malteri": 100,
  malteri: 200,
  "keramika-i-lepkovi": 300,
  lepkovi: 400,
  "keramicke-plocice": 500,
  izolacija: 600,
  "boje-i-fasade": 700,
  hidroizolacija: 800,
  "gips-i-suva-gradnja": 900,
  "vodovod-i-kanalizacija": 1000,
  elektromaterijal: 1100,
  "alat-i-pribor": 1200,
  "rucni-alat": 1300,
  "pribor-i-sitna-roba": 1400,
  "basta-i-dvoriste": 1500,
};

function productId(categorySlug: string, position: number): string {
  const block = ID_BLOCKS[categorySlug];
  if (block === undefined) throw new Error(`No id block for placeholder category: ${categorySlug}`);
  if (position >= 99) throw new Error(`Id block of ${categorySlug} is full`);
  return String(block + position + 1);
}

// Izolacija holds exactly 30 products (US-002 page size), generated from thickness series.
function insulationSeeds(): ProductSeed[] {
  const series: { name: string; brand?: string; pricePerCm: number; thicknesses: number[] }[] = [
    { name: "Stiropor EPS 80 fasadni", pricePerCm: 70, thicknesses: [2, 3, 4, 5, 8, 10, 15] },
    { name: "Stiropor EPS 100 podni", pricePerCm: 85, thicknesses: [2, 3, 5, 10] },
    { name: "Grafitni stiropor", brand: "Termoplast", pricePerCm: 95, thicknesses: [5, 8, 10, 15] },
    { name: "XPS ploča", brand: "Gradex", pricePerCm: 140, thicknesses: [2, 3, 5, 8, 10] },
    { name: "Kamena vuna fasadna", brand: "Izolir", pricePerCm: 150, thicknesses: [5, 10, 15] },
    { name: "Kamena vuna za potkrovlje", brand: "Izolir", pricePerCm: 90, thicknesses: [5, 10] },
    { name: "Staklena vuna u rolni", pricePerCm: 60, thicknesses: [5, 10] },
  ];
  const sheets = series.flatMap(({ name, brand, pricePerCm, thicknesses }) =>
    thicknesses.map((cm) => ({
      name: `${name} ${cm} cm`,
      brand,
      unit: "m²" as const,
      price: pricePerCm * cm,
      packaging: `paket = ${Math.max(1, Math.round(30 / cm))} m²`,
    })),
  );
  const others = [
    { name: "Tiplovi za izolaciju 10 cm", unit: "pak" as const, price: 1290, packaging: "pak = 100 kom" },
    { name: "Tiplovi za izolaciju 14 cm", unit: "pak" as const, price: 1590, packaging: "pak = 100 kom" },
    {
      name: "Mrežica za fasadu 145 g/m²",
      unit: "kom" as const,
      price: 4590,
      packaging: "rolna 50 m²",
      packageQty: 50,
      packageQtyUnit: "m²" as PackageQtyUnit,
    },
  ];
  const flags: Record<number, Partial<ProductSeed>> = {
    3: { outOfStock: true },
    7: { oldPrice: 450 },
    12: { noImage: true },
    18: { outOfStock: true },
    22: { quantityStep: 2 },
    27: { noImage: true, minQuantity: 2 },
  };
  return [...sheets, ...others].map((seed, index) => ({
    ...seed,
    sku: `IZO-${String(index + 1).padStart(3, "0")}`,
    ...flags[index],
  }));
}

export const PRODUCT_SEEDS: Record<string, ProductSeed[]> = {
  "cement-i-malteri": [
    F.portlandCement,
    F.whiteCement,
    { sku: "CEM-003", name: "Portland cement 40 kg", brand: "Gradex", unit: "kom", price: 1190, packaging: "vreća 40 kg", packageQty: 40, packageQtyUnit: "kg", quantityStep: 5 },
    { sku: "CEM-004", name: "Cement za malterisanje 40 kg", unit: "kom", price: 950, packaging: "vreća 40 kg", outOfStock: true },
    { sku: "CEM-005", name: "Brzovezujući cement 25 kg", unit: "kom", price: 1100, oldPrice: 1290, packaging: "vreća 25 kg", packageQty: 25, packageQtyUnit: "kg" },
    { sku: "CEM-006", name: "Cement u rinfuzi", unit: "kg", price: 9, minQuantity: 1000 },
    { sku: "CEM-007", name: "Kreč hidratisani 25 kg", unit: "kom", price: 620, packaging: "vreća 25 kg", packageQty: 25, packageQtyUnit: "kg" },
    { sku: "CEM-008", name: "Pesak rečni 40 kg", unit: "kom", price: 390, packaging: "džak 40 kg" },
    { sku: "CEM-009", name: "Aditiv za beton", unit: "l", price: 780, noImage: true },
    { sku: "CEM-010", name: "Plastifikator za beton 5 l", unit: "kom", price: 2400, packaging: "kanister 5 l", packageQty: 5, packageQtyUnit: "l" },
    { sku: "CEM-011", name: "Antifriz za beton 10 l", unit: "kom", price: 3100, packaging: "kanister 10 l", packageQty: 10, packageQtyUnit: "l", outOfStock: true },
    { sku: "CEM-012", name: "Polipropilenska vlakna za beton 900 g", unit: "kom", price: 650, packaging: "kesa 900 g", packageQty: 0.9, packageQtyUnit: "kg" },
    {
      sku: "CEM-013",
      name: "Cement sa dodatkom zgure i krečnjaka za zidanje i malterisanje unutrašnjih i spoljašnjih zidova, pogodan za rad pri niskim temperaturama, vreća 25 kg",
      unit: "kom",
      price: 780,
      packaging: "vreća 25 kg",
      packageQty: 25,
      packageQtyUnit: "kg",
    },
    { sku: "CEM-014", name: "Betonski blok 20 cm", brand: "Gradex", unit: "kom", price: 145, quantityStep: 10 },
    { sku: "CEM-015", name: "Armaturna mreža Q-188", unit: "kom", price: 3990, packaging: "tabla 2,15 × 6 m", noImage: true },
    { sku: "CEM-016", name: "Cementna glet masa 20 kg", brand: "Termoplast", unit: "kom", price: 1350, packaging: "vreća 20 kg", packageQty: 20, packageQtyUnit: "kg" },
  ],
  malteri: [
    { sku: "MAL-001", name: "Malter za zidanje 40 kg", unit: "kom", price: 540, packaging: "vreća 40 kg", packageQty: 40, packageQtyUnit: "kg" },
    { sku: "MAL-002", name: "Produžni malter 40 kg", brand: "Gradex", unit: "kom", price: 590, packaging: "vreća 40 kg", packageQty: 40, packageQtyUnit: "kg" },
    { sku: "MAL-003", name: "Krečni malter za unutrašnje zidove 30 kg", unit: "kom", price: 670, packaging: "vreća 30 kg", packageQty: 30, packageQtyUnit: "kg" },
    { sku: "MAL-004", name: "Mašinski malter 30 kg", unit: "kom", price: 720, oldPrice: 840, packaging: "vreća 30 kg", packageQty: 30, packageQtyUnit: "kg" },
    { sku: "MAL-005", name: "Termoizolacioni malter 50 l", unit: "kom", price: 1890, packaging: "vreća 50 l", packageQty: 50, packageQtyUnit: "l", outOfStock: true },
    { sku: "MAL-006", name: "Sanirni malter 25 kg", brand: "Termoplast", unit: "kom", price: 2450, packaging: "vreća 25 kg", packageQty: 25, packageQtyUnit: "kg" },
    { sku: "MAL-007", name: "Dekorativni malter 1,5 mm 25 kg", unit: "kom", price: 3200, packaging: "kofa 25 kg", packageQty: 25, packageQtyUnit: "kg", noImage: true },
    { sku: "MAL-008", name: "Vatrostalni malter za kamine 5 kg", unit: "kom", price: 990, packaging: "kofa 5 kg", packageQty: 5, packageQtyUnit: "kg" },
  ],
  "keramika-i-lepkovi": [],
  // Exactly the brand set of the US-002 scenario: 3 "Ceresit", 1 "ceresit", 2 "Knauf", 2 without brand.
  lepkovi: [
    F.ceresitCm11,
    { sku: "LEP-002", name: "Fleksibilni lepak za pločice CM 17", brand: "Ceresit", unit: "kom", price: 2350, packaging: "vreća 25 kg", packageQty: 25, packageQtyUnit: "kg" },
    { sku: "LEP-003", name: "Lepak za kamenu vunu CT 190", brand: "Ceresit", unit: "kom", price: 1890, packaging: "vreća 25 kg", packageQty: 25, packageQtyUnit: "kg", outOfStock: true },
    { sku: "LEP-004", name: "Lepak za pločice CM 9", brand: "ceresit", unit: "kom", price: 1050, packaging: "vreća 25 kg", packageQty: 25, packageQtyUnit: "kg" },
    // The name already contains its brand (BR-023): the full name must not repeat "Knauf".
    { sku: "LEP-005", name: "Knauf Perlfix lepak za gips-ploče 25 kg", brand: "Knauf", unit: "kom", price: 1450, packaging: "vreća 25 kg", packageQty: 25, packageQtyUnit: "kg" },
    { sku: "LEP-006", name: "Lepak za stiropor i mrežicu 25 kg", brand: "Knauf", unit: "kom", price: 1150, packaging: "vreća 25 kg", packageQty: 25, packageQtyUnit: "kg", noImage: true },
    F.tileAdhesivePromo,
    F.tileAdhesive25,
  ],
  "keramicke-plocice": [
    F.ceramicTiles,
    F.floorTilesPack,
    { sku: "PLO-003", name: "Zidne pločice bele sjajne 25×40", unit: "m²", price: 990, oldPrice: 1190, packaging: "kutija = 1,5 m²", packageQty: 1.5, packageQtyUnit: "m²" },
    { sku: "PLO-004", name: "Fuga za pločice siva 2 kg", brand: "Termoplast", unit: "kom", price: 420, packaging: "kesa 2 kg", packageQty: 2, packageQtyUnit: "kg" },
    { sku: "PLO-005", name: "Aluminijumska lajsna za pločice", unit: "m", price: 160, packaging: "šipka 2,5 m", noImage: true, outOfStock: true },
  ],
  izolacija: insulationSeeds(),
  // Same name with two brands, and "Šumadija Kolor" / "Sumadija Kolor" differing only in diacritics.
  "boje-i-fasade": [
    { sku: "BOJ-001", name: "Fasadna boja bela 15 l", brand: "Šumadija Kolor", unit: "kom", price: 4500, packaging: "kofa 15 l", packageQty: 15, packageQtyUnit: "l" },
    { sku: "BOJ-002", name: "Fasadna boja bela 15 l", brand: "Gradex", unit: "kom", price: 4290, packaging: "kofa 15 l", packageQty: 15, packageQtyUnit: "l" },
    { sku: "BOJ-003", name: "Unutrašnja boja bela 10 l", brand: "Sumadija Kolor", unit: "kom", price: 2800, packaging: "kofa 10 l", packageQty: 10, packageQtyUnit: "l" },
    { sku: "BOJ-004", name: "Periva unutrašnja boja 5 l", brand: "Šumadija Kolor", unit: "kom", price: 2100, oldPrice: 2490, packaging: "kofa 5 l", packageQty: 5, packageQtyUnit: "l" },
    { sku: "BOJ-005", name: "Temeljna boja za zidove 5 l", unit: "kom", price: 1800, packaging: "kofa 5 l", packageQty: 5, packageQtyUnit: "l" },
    { sku: "BOJ-006", name: "Lak za drvo bezbojni 0,75 l", unit: "kom", price: 890, packaging: "limenka 0,75 l", packageQty: 0.75, packageQtyUnit: "l" },
    { sku: "BOJ-007", name: "Emajl boja za metal crna 0,75 l", unit: "kom", price: 990, packaging: "limenka 0,75 l", packageQty: 0.75, packageQtyUnit: "l", outOfStock: true },
    { sku: "BOJ-008", name: "Nitro razređivač", unit: "l", price: 450 },
    {
      sku: "BOJ-009",
      name: "Fasadna boja tonirana po RAL karti za spoljašnje zidove i dekorativne malterske površine 15 l",
      unit: "kom",
      price: 5900,
      packaging: "kofa 15 l",
      packageQty: 15,
      packageQtyUnit: "l",
    },
    { sku: "BOJ-010", name: "Valjak za farbanje 25 cm", unit: "kom", price: 590, noImage: true },
    { sku: "BOJ-011", name: "Ravna četka 50 mm", unit: "kom", price: 240 },
    { sku: "BOJ-012", name: "Silikatna fasadna boja 25 kg", brand: "Termoplast", unit: "kom", price: 7900, packaging: "kofa 25 kg", packageQty: 25, packageQtyUnit: "kg" },
  ],
  hidroizolacija: [
    { sku: "HID-001", name: "Bitumenska traka V4", unit: "kom", price: 3500, packaging: "rolna 10 m²", packageQty: 10, packageQtyUnit: "m²" },
    { sku: "HID-002", name: "Bitumenska traka V3", unit: "kom", price: 2900, packaging: "rolna 10 m²", packageQty: 10, packageQtyUnit: "m²" },
    { sku: "HID-003", name: "Hladni bitumenski premaz 18 kg", brand: "Izolir", unit: "kom", price: 3990, packaging: "kanta 18 kg", packageQty: 18, packageQtyUnit: "kg" },
    { sku: "HID-004", name: "Dvokomponentna hidroizolaciona masa CR 166", brand: "Ceresit", unit: "kom", price: 6900, packaging: "pak 24 kg", packageQty: 24, packageQtyUnit: "kg" },
    { sku: "HID-005", name: "PE folija 0,2 mm", unit: "m²", price: 65, minQuantity: 50 },
    { sku: "HID-006", name: "Čepasta folija za temelje", unit: "m²", price: 290, outOfStock: true },
    { sku: "HID-007", name: "Hidroizolaciona traka za uglove", unit: "m", price: 180, packaging: "rolna 10 m" },
    { sku: "HID-008", name: "Prajmer za bitumenske trake 5 l", unit: "kom", price: 1690, oldPrice: 1990, packaging: "kanta 5 l", packageQty: 5, packageQtyUnit: "l" },
    {
      sku: "HID-009",
      name: "Tečna gumena membrana za ravne krovove, bela, za betonske i limene podloge 20 kg",
      unit: "kom",
      price: 9900,
      packaging: "kanta 20 kg",
      packageQty: 20,
      packageQtyUnit: "kg",
      noImage: true,
    },
    { sku: "HID-010", name: "Geotekstil 200 g/m²", unit: "m²", price: 95 },
  ],
  "gips-i-suva-gradnja": [
    { sku: "GIP-001", name: "Gips-ploča standardna 12,5 mm", brand: "Knauf", unit: "kom", price: 690, packaging: "ploča 1,2 × 2 m", packageQty: 2.4, packageQtyUnit: "m²" },
    { sku: "GIP-002", name: "Gips-ploča vodootporna 12,5 mm", brand: "Knauf", unit: "kom", price: 890, packaging: "ploča 1,2 × 2 m", packageQty: 2.4, packageQtyUnit: "m²" },
    { sku: "GIP-003", name: "Gips-ploča vatrootporna 12,5 mm", brand: "Knauf", unit: "kom", price: 990, packaging: "ploča 1,2 × 2 m", packageQty: 2.4, packageQtyUnit: "m²", outOfStock: true },
    { sku: "GIP-004", name: "CW profil 50 mm", unit: "kom", price: 420, packaging: "šipka 3 m", packageQty: 3, packageQtyUnit: "m" },
    { sku: "GIP-005", name: "UW profil 50 mm", unit: "kom", price: 360, packaging: "šipka 3 m", packageQty: 3, packageQtyUnit: "m" },
    { sku: "GIP-006", name: "CD profil 60 mm", unit: "kom", price: 480, packaging: "šipka 4 m", packageQty: 4, packageQtyUnit: "m", quantityStep: 10 },
    { sku: "GIP-007", name: "Šrafovi za gips-ploče 3,5×25 mm", unit: "pak", price: 1450, packaging: "pak = 1000 kom" },
    { sku: "GIP-008", name: "Bandaž traka 50 m", unit: "kom", price: 320, packaging: "rolna 50 m", packageQty: 50, packageQtyUnit: "m" },
    { sku: "GIP-009", name: "Glet masa za gips-ploče 25 kg", unit: "kom", price: 1690, oldPrice: 1890, packaging: "vreća 25 kg", packageQty: 25, packageQtyUnit: "kg", noImage: true },
    { sku: "GIP-010", name: "Aluminijumska ugaona lajsna", unit: "m", price: 110 },
  ],
  "vodovod-i-kanalizacija": [
    { sku: "VOD-001", name: "PPR cev 20 mm", unit: "m", price: 120, packaging: "šipka 4 m", quantityStep: 4 },
    { sku: "VOD-002", name: "PPR cev 25 mm", unit: "m", price: 170, packaging: "šipka 4 m", quantityStep: 4 },
    { sku: "VOD-003", name: "PPR koleno 20 mm 90°", unit: "kom", price: 35, quantityStep: 10 },
    { sku: "VOD-004", name: "PPR spojnica 20 mm", unit: "kom", price: 25 },
    { sku: "VOD-005", name: "PVC kanalizaciona cev 110 mm", unit: "kom", price: 890, packaging: "dužina 2 m", packageQty: 2, packageQtyUnit: "m" },
    { sku: "VOD-006", name: "PVC kanalizaciona cev 50 mm", unit: "kom", price: 290, packaging: "dužina 1 m", packageQty: 1, packageQtyUnit: "m", outOfStock: true },
    { sku: "VOD-007", name: "Kuglasti ventil 1/2\"", brand: "Hidrotek", unit: "kom", price: 690 },
    { sku: "VOD-008", name: "Kuglasti ventil 3/4\"", brand: "Hidrotek", unit: "kom", price: 890, oldPrice: 990 },
    { sku: "VOD-009", name: "Teflon traka 12 m", unit: "kom", price: 90, noImage: true },
    { sku: "VOD-010", name: "Sanitarni silikon beli 280 ml", unit: "kom", price: 450, packaging: "kartuša 280 ml", packageQty: 0.28, packageQtyUnit: "l" },
  ],
  elektromaterijal: [
    { sku: "ELE-001", name: "Kabl PP-Y 3×1,5 mm²", unit: "m", price: 95, minQuantity: 10 },
    { sku: "ELE-002", name: "Kabl PP-Y 3×2,5 mm²", unit: "m", price: 145 },
    { sku: "ELE-003", name: "Kabl PP-Y 5×2,5 mm²", unit: "m", price: 240, outOfStock: true },
    { sku: "ELE-004", name: "Razvodna kutija 80×80 mm", unit: "kom", price: 120, quantityStep: 5 },
    { sku: "ELE-005", name: "Gips-kutija za prekidač Ø 60 mm", brand: "Elektroprom", unit: "kom", price: 25, quantityStep: 10 },
    { sku: "ELE-006", name: "Rebrasta instalaciona cev 16 mm", unit: "kom", price: 1290, packaging: "kolut 50 m", packageQty: 50, packageQtyUnit: "m" },
    { sku: "ELE-007", name: "Rebrasta instalaciona cev 20 mm", unit: "kom", price: 1590, oldPrice: 1790, packaging: "kolut 50 m", packageQty: 50, packageQtyUnit: "m" },
    { sku: "ELE-008", name: "Izolir traka crna", unit: "kom", price: 80, noImage: true },
    { sku: "ELE-009", name: "Šuko utičnica bela", brand: "Elektroprom", unit: "kom", price: 290 },
    { sku: "ELE-010", name: "Produžni kabl sa 5 utičnica i prekidačem, kabl 3 m, za radionice i gradilišta", unit: "kom", price: 1450 },
  ],
  "alat-i-pribor": [],
  "rucni-alat": [
    { sku: "ALA-001", name: "Zidarska mistrija 200 mm", brand: "Alatnica", unit: "kom", price: 790 },
    { sku: "ALA-002", name: "Aluminijumska libela 60 cm", brand: "Alatnica", unit: "kom", price: 1800 },
    { sku: "ALA-003", name: "Metar 5 m", unit: "kom", price: 800 },
    { sku: "ALA-004", name: "Gleterica od nerđajućeg čelika 280 mm", unit: "kom", price: 990, oldPrice: 1190 },
    { sku: "ALA-005", name: "Lopata za beton", unit: "kom", price: 1350, outOfStock: true },
    { sku: "ALA-006", name: "Zidarski čekić 600 g", brand: "Alatnica", unit: "kom", price: 1500, noImage: true },
    { sku: "ALA-007", name: "Set odvijača", unit: "pak", price: 2200, packaging: "pak = 8 kom" },
    { sku: "ALA-008", name: "Kofa za malter 12 l", unit: "kom", price: 290 },
  ],
  // Exactly three products for the US-002 default-sort scenario: Cement, Čelični čekić, Šrafovi.
  "pribor-i-sitna-roba": [
    { sku: "SIT-001", name: "Cement za popravke 5 kg", unit: "kom", price: 490, packaging: "kanta 5 kg", packageQty: 5, packageQtyUnit: "kg" },
    F.steelHammer,
    F.screws,
  ],
  "basta-i-dvoriste": [
    F.fertiliser,
    { sku: "BAS-002", name: "Đubrivo za travnjak 10 kg", brand: "Zelengaj", unit: "kom", price: 1490, packaging: "džak 10 kg", packageQty: 10, packageQtyUnit: "kg" },
    { sku: "BAS-003", name: "Supstrat za cveće 50 l", unit: "kom", price: 690, packaging: "džak 50 l", packageQty: 50, packageQtyUnit: "l" },
    { sku: "BAS-004", name: "Baštensko crevo 1/2\" 25 m", unit: "kom", price: 1990, packaging: "kolut 25 m", packageQty: 25, packageQtyUnit: "m" },
    { sku: "BAS-005", name: "Baštenska kolica 80 l", unit: "kom", price: 6900, outOfStock: true },
    { sku: "BAS-006", name: "Metalne grablje", unit: "kom", price: 890, noImage: true },
    { sku: "BAS-007", name: "Seme trave za sportske terene", brand: "Zelengaj", unit: "kg", price: 990 },
    { sku: "BAS-008", name: "Betonska ploča za stazu 40×40", unit: "kom", price: 260, oldPrice: 290, quantityStep: 5 },
    { sku: "BAS-009", name: "Baštenski ivičnjak 100×20×5 cm", unit: "kom", price: 390 },
    {
      sku: "BAS-010",
      name: "Pocinkovana pletena mreža za ogradu, visina 150 cm, rolna 25 m, za dvorišta i bašte",
      unit: "kom",
      price: 7900,
      packaging: "rolna 25 m",
      packageQty: 25,
      packageQtyUnit: "m",
    },
  ],
};

const DEFAULT_SPECS: readonly (readonly [string, string])[] = [
  ["Tehnički podaci", "[PLACEHOLDER] Dostavlja klijent"],
];

function images(seed: ProductSeed, imageKey: PlaceholderImageKey, name: string): CatalogImage[] {
  if (seed.noImage) return [];
  const gallery: PlaceholderImageKey[] = [imageKey];
  for (let n = 0; n < (seed.extraImages ?? 0); n++) gallery.push(n % 2 === 0 ? "construction" : imageKey);
  // FR-139: the main image's alt is the full name, the others add ", slika N".
  return gallery.map((key, index) => placeholderImage(key, index === 0 ? name : `${name}, slika ${index + 1}`));
}

export function buildProducts(seedsByCategory: Record<string, ProductSeed[]>): CatalogProduct[] {
  const entries = Object.entries(seedsByCategory).flatMap(([categorySlug, seeds]) =>
    seeds.map((seed, position) => ({ categorySlug, seed, id: productId(categorySlug, position) })),
  );

  // Explicit slugs are reserved first, so a generated slug can never take one of them.
  const takenSlugs = new Set(entries.flatMap(({ seed }) => (seed.slug ? [seed.slug.toLowerCase()] : [])));

  return entries.map(({ categorySlug, seed, id }) => {
    const brand = cleanBrand(seed.brand);
    const name = fullName(seed.name, brand);
    let slug = seed.slug;
    if (slug === undefined) {
      slug = uniqueSlug(name, (candidate) => takenSlugs.has(candidate));
      takenSlugs.add(slug);
    }

    return {
      id,
      sku: seed.sku,
      slug,
      name: seed.name,
      brand,
      categoryId: categoryIdBySlug(categorySlug),
      unit: seed.unit,
      packaging: seed.packaging ?? null,
      packageQty: seed.packageQty ?? null,
      packageQtyUnit: seed.packageQtyUnit ?? null,
      price: seed.price,
      oldPrice: seed.oldPrice ?? null,
      outOfStock: seed.outOfStock ?? false,
      description: `[PLACEHOLDER] Opis proizvoda „${name}“. Pravi opis, tehničke podatke i fotografije dostavlja klijent.`,
      specs: (seed.specs ?? DEFAULT_SPECS).map(([label, value]) => ({ label, value })),
      images: images(seed, CATEGORY_IMAGE_KEYS[categorySlug], name),
      minQuantity: seed.minQuantity ?? null,
      quantityStep: seed.quantityStep ?? null,
      seoTitle: null,
      seoDescription: null,
    };
  });
}

export const placeholderProducts: CatalogProduct[] = buildProducts(PRODUCT_SEEDS);
