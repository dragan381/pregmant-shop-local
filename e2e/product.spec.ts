import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { FIXTURE_PRODUCTS, placeholderCategories, placeholderProducts } from "../data/placeholder";
import { placeholderSettings } from "../data/placeholder/settings";
import { topPromotions } from "../lib/catalog/promotion";
import type { CatalogProduct } from "../lib/catalog/types";

// Phase 4: product page (US-004, FR-021, FR-022, FR-026, FR-140), structured data (US-017, FR-101),
// home page (US-010, FR-056, FR-057, FR-059, FR-065, FR-120) and /akcije (FR-114).

const PHONE_VIEWPORT = { width: 390, height: 844 };
const DESKTOP_VIEWPORT = { width: 1280, height: 800 };
const TEL_HREF = "tel:+381110000000";
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

function productBySku(sku: string): CatalogProduct {
  const product = placeholderProducts.find((p) => p.sku === sku);
  if (!product) throw new Error(`No placeholder product ${sku}`);
  return product;
}

const productPath = (product: CatalogProduct) => `/proizvodi/${product.slug}`;
const flagged = placeholderProducts.find((p) => p.outOfStock)!;
const withoutPhoto = placeholderProducts.find((p) => p.images.length === 0)!;
const longest = placeholderProducts.reduce((a, b) => (a.name.length >= b.name.length ? a : b));
const topLevelCategories = placeholderCategories
  .filter((c) => c.parentId === null)
  .sort((a, b) => a.sortOrder - b.sortOrder);

async function gotoHydrated(page: Page, url: string) {
  await page.goto(url);
  await expect(page.getByTestId("cart-count")).toHaveAttribute("data-hydrated", "true");
}

async function expectTapTarget(locator: Locator, name: string) {
  const box = await locator.boundingBox();
  expect(box, `${name} is rendered`).not.toBeNull();
  expect(box!.width, `${name} width`).toBeGreaterThanOrEqual(44);
  expect(box!.height, `${name} height`).toBeGreaterThanOrEqual(44);
}

async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, "horizontal overflow in px").toBeLessThanOrEqual(0);
}

/** Every JSON-LD block of the page, parsed. */
async function jsonLd(page: Page): Promise<Record<string, unknown>[]> {
  const texts = await page.locator('script[type="application/ld+json"]').allTextContents();
  return texts.map((text) => JSON.parse(text) as Record<string, unknown>);
}

async function jsonLdOfType(page: Page, type: string): Promise<Record<string, unknown>> {
  const found = (await jsonLd(page)).filter((data) => data["@type"] === type);
  expect(found, `one ${type} block`).toHaveLength(1);
  return found[0];
}

const purchase = (page: Page) => page.getByRole("region", { name: "Cena i poručivanje" });

test.describe("product page (US-004)", () => {
  test.use({ viewport: PHONE_VIEWPORT });

  test("shows breadcrumbs, name, šifra, price with PDV note, stepper, button and specification", async ({ page }) => {
    const cement = productBySku(FIXTURE_PRODUCTS.whiteCement.sku);
    await gotoHydrated(page, "/proizvodi/beli-cement-25kg");

    await expect(page).toHaveTitle("Beli cement 25 kg | PREGMAT");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Beli cement 25 kg");

    const crumbs = page.getByRole("navigation", { name: "Putanja" });
    await expect(crumbs.getByRole("link", { name: "Početna" })).toHaveAttribute("href", "/");
    await expect(crumbs.getByRole("link", { name: "Cement i malteri" })).toHaveAttribute("href", "/kategorije/cement-i-malteri");
    await expect(crumbs.locator('[aria-current="page"]')).toHaveText("Beli cement 25 kg");

    await expect(page.getByText("Šifra: CEM-002")).toBeVisible();
    await expect(page.getByTestId("product-price")).toHaveText("1.200 RSD / kom");
    await expect(purchase(page).getByText("cena sa PDV-om")).toBeVisible();
    await expect(purchase(page).getByText("Pakovanje: vreća 25 kg")).toBeVisible();
    await expect(purchase(page).getByLabel(/^Količina \(kom\)/)).toHaveValue("1");
    await expect(purchase(page).getByRole("button", { name: "Dodaj u zahtev" })).toBeVisible();

    const specs = page.getByRole("table");
    for (const spec of cement.specs) {
      await expect(specs.getByRole("row", { name: new RegExp(spec.label) })).toContainText(spec.value);
    }

    // Main image plus the two further images listed below it (FR-023 thumbnails come in Phase 13).
    await expect(page.getByRole("img", { name: "Beli cement 25 kg", exact: true })).toBeVisible();
    await expect(page.getByRole("list", { name: "Još fotografija" }).getByRole("img")).toHaveCount(2);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/proizvodi\/beli-cement-25kg$/);
  });

  test("adds the chosen quantity to the request from the product page", async ({ page }) => {
    await gotoHydrated(page, "/proizvodi/beli-cement-25kg");
    await purchase(page).getByRole("button", { name: "Povećaj količinu" }).click();
    await purchase(page).getByRole("button", { name: "Dodaj u zahtev" }).click();
    await expect(page.getByTestId("cart-count")).toHaveText(/1$/);
    await expect(page.getByText("Beli cement 25 kg — 2 kom")).toBeVisible();
  });

  test("shows the unit price of a prepackaged product", async ({ page }) => {
    await page.goto(productPath(productBySku(FIXTURE_PRODUCTS.tileAdhesive25.sku)));
    await expect(page.getByTestId("product-price")).toHaveText("1.500 RSD / kom");
    await expect(page.getByTestId("unit-price")).toHaveText("60 RSD / kg");
  });

  test("shows no second price without a package quantity, nor for a product sold per m²", async ({ page }) => {
    await page.goto(productPath(productBySku(FIXTURE_PRODUCTS.screws.sku)));
    await expect(page.getByTestId("product-price")).toHaveText("6 RSD / kom");
    await expect(page.getByTestId("unit-price")).toHaveCount(0);

    await page.goto(productPath(productBySku(FIXTURE_PRODUCTS.floorTilesPack.sku)));
    await expect(page.getByTestId("product-price")).toHaveText("1.590 RSD / m²");
    await expect(page.getByTestId("unit-price")).toHaveCount(0);
  });

  test("a flagged product shows the badge and a call link instead of the stepper", async ({ page }) => {
    await page.goto(productPath(flagged));
    await expect(page.getByText("Nema na stanju", { exact: true })).toBeVisible();
    const call = purchase(page).getByRole("link", { name: /Pozovite za dostupnost/ });
    await expect(call).toHaveAttribute("href", TEL_HREF);
    await expectTapTarget(call, "Pozovite za dostupnost");
    await expect(page.getByRole("button", { name: "Dodaj u zahtev" })).toHaveCount(0);
  });

  test("a product without a photo shows the category placeholder", async ({ page }) => {
    await page.goto(productPath(withoutPhoto));
    await expect(page.getByRole("img", { name: withoutPhoto.name, exact: true })).toBeVisible();
    await expect(page.locator("main img")).toHaveCount(0);
  });

  test("a very long name wraps without horizontal scrolling; controls are 44 px tap targets", async ({ page }) => {
    await gotoHydrated(page, productPath(longest));
    await expectNoHorizontalScroll(page);
    for (const name of ["Smanji količinu", "Povećaj količinu", "Dodaj u zahtev"]) {
      await expectTapTarget(purchase(page).getByRole("button", { name }), name);
    }
    await expectTapTarget(purchase(page).getByLabel(/^Količina/), "Količina");
  });

  test("an unknown product answers 404", async ({ page }) => {
    const response = await page.goto("/proizvodi/ne-postoji");
    expect(response?.status()).toBe(404);
  });

  test("has no WCAG A/AA violations (axe)", async ({ page }) => {
    await gotoHydrated(page, "/proizvodi/beli-cement-25kg");
    const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });

  test("lays the images out left and the ordering block right at 1280 px", async ({ page }) => {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    await page.goto("/proizvodi/beli-cement-25kg");
    const image = await page.getByRole("img", { name: "Beli cement 25 kg", exact: true }).boundingBox();
    const block = await purchase(page).boundingBox();
    expect(image && block, "image and ordering block are rendered").toBeTruthy();
    expect(block!.x).toBeGreaterThan(image!.x + image!.width - 1);
    expect(block!.y).toBeLessThan(image!.y + image!.height);
    await expectNoHorizontalScroll(page);
  });
});

test.describe("structured data (US-017, FR-101)", () => {
  test("product page: Product with Offer price, RSD and InStock, and a BreadcrumbList", async ({ page }) => {
    const cement = productBySku(FIXTURE_PRODUCTS.portlandCement.sku);
    await page.goto(productPath(cement));
    const product = await jsonLdOfType(page, "Product");
    expect(product.sku).toBe("CEM-001");
    expect(product.offers).toMatchObject({
      "@type": "Offer",
      price: 850,
      priceCurrency: "RSD",
      availability: "https://schema.org/InStock",
    });
    expect(product).not.toHaveProperty("brand");

    const breadcrumbs = await jsonLdOfType(page, "BreadcrumbList");
    const names = (breadcrumbs.itemListElement as { name: string; position: number; item: string }[]).map((i) => i.name);
    expect(names).toEqual(["Početna", "Cement i malteri", cement.name]);
  });

  test("a flagged product is OutOfStock and stays indexable", async ({ page }) => {
    await page.goto(productPath(flagged));
    const product = await jsonLdOfType(page, "Product");
    expect((product.offers as Record<string, unknown>).availability).toBe("https://schema.org/OutOfStock");
    await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
  });

  test("a product with a brand names it", async ({ page }) => {
    await page.goto(productPath(productBySku(FIXTURE_PRODUCTS.ceresitCm11.sku)));
    const product = await jsonLdOfType(page, "Product");
    expect(product.brand).toEqual({ "@type": "Brand", name: "Ceresit" });
  });

  test("category page: a BreadcrumbList with the parent of a subcategory", async ({ page }) => {
    await page.goto("/kategorije/lepkovi");
    const breadcrumbs = await jsonLdOfType(page, "BreadcrumbList");
    const items = breadcrumbs.itemListElement as { name: string; position: number; item: string }[];
    expect(items.map((i) => i.name)).toEqual(["Početna", "Keramika i lepkovi", "Lepkovi"]);
    expect(items.map((i) => i.position)).toEqual([1, 2, 3]);
    expect(items[2].item).toMatch(/^https?:\/\/[^/]+\/kategorije\/lepkovi$/);
  });
});

test.describe("home page (US-010)", () => {
  test.use({ viewport: PHONE_VIEWPORT });

  test("shows no banner box while no banner is active", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("promo-banner")).toHaveCount(0);
    await expect(page.getByText("Reklamni prostor")).toHaveCount(0);
  });

  test("shows every top-level category in a grid, without a carousel", async ({ page }) => {
    await page.goto("/");
    const links = page.getByTestId("category-grid").getByRole("link");
    await expect(links).toHaveText(topLevelCategories.map((c) => c.name));
    for (const [index, category] of topLevelCategories.entries()) {
      await expect(links.nth(index)).toHaveAttribute("href", `/kategorije/${category.slug}`);
    }
    await expect(page.locator(".embla, [aria-roledescription='carousel']")).toHaveCount(0);
    await expectTapTarget(links.first(), "category tile");
  });

  test("shows the 8 promoted products with the largest discount and a link to /akcije", async ({ page }) => {
    await page.goto("/");
    const expected = topPromotions(placeholderProducts, 8).map((p) => p.name);
    const promotions = page.getByTestId("promo-list");
    await expect(promotions.getByRole("article")).toHaveCount(8);
    await expect(promotions.getByRole("heading", { level: 3 })).toHaveText(expected);
    await expect(page.getByRole("link", { name: "Sve akcije" })).toHaveAttribute("href", "/akcije");
    // FR-022: every displayed price carries the PDV note, on cards too.
    await expect(promotions.getByText("cena sa PDV-om")).toHaveCount(8);
  });

  test("category list rows show \"cena sa PDV-om\" next to every price (FR-022)", async ({ page }) => {
    await page.goto("/kategorije/izolacija");
    const items = page.getByTestId("product-list").getByRole("article");
    await expect(items).toHaveCount(24);
    await expect(page.getByTestId("product-list").getByText("cena sa PDV-om")).toHaveCount(24);
  });

  test("hero: one h1 from the settings, a search field and the call button", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(placeholderSettings.heroTitle);
    await expect(page).toHaveTitle("PREGMAT | Građevinski materijal i alat");

    const call = page.getByRole("link", { name: /^Pozovite: / });
    await expect(call).toHaveAttribute("href", TEL_HREF);
    await expectTapTarget(call, "hero call button");

    const search = page.getByRole("search", { name: "Pretraga na početnoj strani" });
    await search.getByRole("searchbox").fill("cem-001");
    await search.getByRole("searchbox").press("Enter");
    await expect(page).toHaveURL(/\/pretraga\?q=cem-001$/);
    await expect(page.getByRole("heading", { level: 2, name: FIXTURE_PRODUCTS.portlandCement.name })).toBeVisible();
  });

  test("contact strip: phone, email and working hours", async ({ page }) => {
    await page.goto("/");
    const strip = page.getByRole("region", { name: "Poručite i telefonom" });
    await expect(strip.getByRole("link", { name: placeholderSettings.phone })).toHaveAttribute("href", TEL_HREF);
    await expect(strip.getByRole("link", { name: placeholderSettings.email })).toHaveAttribute(
      "href",
      `mailto:${placeholderSettings.email}`,
    );
    await expect(strip.getByText(placeholderSettings.workingHours)).toBeVisible();
  });

  test("has no horizontal scroll at 390 px and no WCAG A/AA violations (axe)", async ({ page }) => {
    await gotoHydrated(page, "/");
    await expectNoHorizontalScroll(page);
    const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });

  test("shows the category grid in 5 columns at 1280 px", async ({ page }) => {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    await page.goto("/");
    const tops = await page
      .getByTestId("category-grid")
      .getByRole("listitem")
      .evaluateAll((items) => items.map((item) => Math.round(item.getBoundingClientRect().top)));
    expect(tops.filter((top) => top === tops[0])).toHaveLength(5);
  });
});

test.describe("promotions page (FR-114)", () => {
  test.use({ viewport: PHONE_VIEWPORT });

  test("lists every product on promotion with filters and a canonical link", async ({ page }) => {
    const promoted = placeholderProducts.filter((p) => p.oldPrice !== null && p.oldPrice > p.price);
    await page.goto("/akcije");
    await expect(page).toHaveTitle("Akcije | PREGMAT");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Akcije");
    const items = page.getByTestId("product-list").getByRole("article");
    await expect(items).toHaveCount(promoted.length);
    for (const item of await items.all()) {
      await expect(item.getByText("Akcija", { exact: true })).toBeVisible();
    }
    await expect(page.getByRole("button", { name: /^Filteri/ })).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/akcije$/);
  });

  test("a sorted list is noindex, follow", async ({ page }) => {
    await page.goto("/akcije?sort=cena-rastuce");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, follow");
  });
});
