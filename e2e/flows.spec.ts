import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { FIXTURE_CATEGORIES, FIXTURE_PRODUCTS, placeholderCategories, placeholderProducts } from "../data/placeholder";
import { DEFAULT_LIST_PARAMS } from "../lib/catalog/listParams";
import { applyListQuery } from "../lib/catalog/listQuery";
import type { ListParams } from "../lib/catalog/types";

// NFR-023 flows 1-3 and US-001 to US-003 (FR-001 to FR-020, FR-028 to FR-032, FR-102, NFR-016).

const PHONE_VIEWPORT = { width: 390, height: 844 };
const DESKTOP_VIEWPORT = { width: 1280, height: 800 };
const TEL_HREF = "tel:+381110000000";
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const CART_KEY = "pregmat.zahtev";
/**
 * Client navigations (filters, sort, links) may load a new route chunk first; under three
 * parallel browsers on a laptop that took up to ~10 s in Firefox, so URL waits get more time.
 */
const NAV = { timeout: 15_000 };

const IZOLACIJA = FIXTURE_CATEGORIES.thirtyProducts;
const izolacijaPath = `/kategorije/${IZOLACIJA}`;

function categoryId(slug: string): string {
  const category = placeholderCategories.find((c) => c.slug === slug);
  if (!category) throw new Error(`No placeholder category ${slug}`);
  return category.id;
}

/** Product names the engine lists for a category, in order: what the page must show. */
function expectedNames(slug: string, params: Partial<ListParams> = {}): string[] {
  return applyListQuery(placeholderProducts, placeholderCategories, {
    ...DEFAULT_LIST_PARAMS,
    ...params,
    categoryId: categoryId(slug),
  }).items.map((product) => product.name);
}

const items = (page: Page) => page.getByTestId("product-list").getByRole("article");
const itemNames = (page: Page) => page.getByTestId("product-list").getByRole("heading", { level: 2 });
const filtersButton = (page: Page) => page.getByRole("button", { name: /^Filteri/ });
const sheet = (page: Page) => page.getByRole("dialog", { name: "Filteri" });
const query = (page: Page) => new URL(page.url()).searchParams;

/**
 * Waits until React has hydrated the page: typing into a controlled field before that is lost
 * (seen in WebKit). The header count gets `data-hydrated` from the cart's first effect.
 */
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

/** The stored cart lines (the drawer UI is rebuilt in Phase 5). */
async function storedLines(page: Page): Promise<{ productId: string; quantity: number; product: { unit: string; price: number } }[]> {
  const raw = await page.evaluate((key) => window.localStorage.getItem(key), CART_KEY);
  return raw === null ? [] : JSON.parse(raw).lines;
}

test.describe("flow 1: browse and filter a category (US-002)", () => {
  test.use({ viewport: PHONE_VIEWPORT });

  test("availability and price filters return to page 1, live in the URL and survive a new tab", async ({ page, context }) => {
    await gotoHydrated(page, `${izolacijaPath}?strana=2`);
    await expect(items(page)).toHaveCount(6);

    await filtersButton(page).click();
    await expect(sheet(page)).toBeVisible();
    await sheet(page).getByLabel("Sakrij nedostupne").check();
    await expect.poll(() => query(page).get("dostupno"), NAV).toBe("1");
    await sheet(page).getByLabel("Cena do").fill("1000");
    await sheet(page).getByLabel("Cena do").press("Enter");
    await expect.poll(() => query(page).get("cenaDo"), NAV).toBe("1000");
    expect(query(page).get("dostupno")).toBe("1");
    expect(query(page).has("strana")).toBe(false);

    await page.keyboard.press("Escape");
    await expect(sheet(page)).toBeHidden();

    const expected = expectedNames(IZOLACIJA, { onlyAvailable: true, priceTo: 1000 });
    const all = placeholderProducts.filter((p) => p.categoryId === categoryId(IZOLACIJA));
    expect(all.some((p) => p.outOfStock && p.price <= 1000), "fixture has a flagged product ≤ 1000 RSD").toBe(true);
    expect(all.some((p) => p.price > 1000), "fixture has a product above 1000 RSD").toBe(true);
    await expect(itemNames(page)).toHaveText(expected);
    await expect(page.getByTestId("product-list")).not.toContainText("Nema na stanju");

    const second = await context.newPage();
    await second.goto(page.url());
    await expect(itemNames(second)).toHaveText(expected);
  });

  test("an empty result offers reset and the phone; reset shows all 30 in the default order", async ({ page }) => {
    await gotoHydrated(page, izolacijaPath);
    await filtersButton(page).click();
    await sheet(page).getByLabel("Cena od").fill("5000");
    await sheet(page).getByLabel("Cena od").press("Enter");
    await expect.poll(() => query(page).get("cenaOd"), NAV).toBe("5000");
    await page.keyboard.press("Escape");

    const main = page.locator("main");
    await expect(main.getByText("Nema proizvoda koji odgovaraju kriterijumima pretrage.")).toBeVisible();
    await expect(main.getByRole("link", { name: /000 0000/ })).toHaveAttribute("href", TEL_HREF);
    await main.getByRole("link", { name: "Resetuj filtere" }).click();

    await expect(itemNames(page)).toHaveText(expectedNames(IZOLACIJA), NAV);
    const params = query(page);
    for (const name of ["strana", "sort", "dostupno", "cenaOd", "cenaDo"]) expect(params.has(name), name).toBe(false);
    await page.getByRole("link", { name: /Sledeća/ }).click();
    await expect(itemNames(page)).toHaveText(expectedNames(IZOLACIJA, { page: 2 }), NAV);
    expect(query(page).get("strana")).toBe("2");
  });

  test("the filters open in a bottom sheet closable with Escape", async ({ page }) => {
    await gotoHydrated(page, izolacijaPath);
    await filtersButton(page).click();
    const box = await sheet(page).boundingBox();
    expect(box!.y + box!.height).toBeGreaterThanOrEqual(PHONE_VIEWPORT.height - 1);
    await page.keyboard.press("Escape");
    await expect(sheet(page)).toBeHidden();
  });

  test("default order is Serbian alphabetical, and price ascending sorts by price (FR-007)", async ({ page }) => {
    await gotoHydrated(page, `/kategorije/${FIXTURE_CATEGORIES.sortTrio}`);
    const names = await itemNames(page).allTextContents();
    expect(names.map((name) => name.split(" ")[0])).toEqual(["Cement", "Čelični", "Šrafovi"]);

    await page.getByLabel("Sortiraj").selectOption("cena-rastuce");
    await expect.poll(() => query(page).get("sort"), NAV).toBe("cena-rastuce");
    await expect(itemNames(page)).toHaveText(expectedNames(FIXTURE_CATEGORIES.sortTrio, { sort: "cena-rastuce" }));
  });
});

test.describe("page size (FR-002)", () => {
  for (const viewport of [PHONE_VIEWPORT, DESKTOP_VIEWPORT]) {
    test(`shows 24 then 6 products at ${viewport.width} px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto(izolacijaPath);
      await expect(items(page)).toHaveCount(24);
      await page.goto(`${izolacijaPath}?strana=2`);
      await expect(items(page)).toHaveCount(6);
    });
  }
});

test.describe("brand filter on the desktop sidebar (FR-008)", () => {
  test.use({ viewport: DESKTOP_VIEWPORT });

  test("Ceresit and Knauf in order; one brand → 4, both → 6, URL brend=ceresit,knauf", async ({ page }) => {
    await gotoHydrated(page, `/kategorije/${FIXTURE_CATEGORIES.adhesives}`);
    const sidebar = page.getByRole("region", { name: "Filteri" });
    const brands = sidebar.getByRole("group", { name: "Brend" }).getByRole("checkbox");
    await expect(brands).toHaveCount(2);
    await expect(sidebar.getByRole("group", { name: "Brend" }).locator("label")).toHaveText([/^Ceresit/, /^Knauf/]);

    await sidebar.getByLabel(/^Ceresit/).check();
    await expect.poll(() => new URL(page.url()).search, NAV).toBe("?brend=ceresit");
    await expect(items(page)).toHaveCount(4);

    await sidebar.getByLabel(/^Knauf/).check();
    await expect.poll(() => new URL(page.url()).search, NAV).toBe("?brend=ceresit,knauf");
    await expect(items(page)).toHaveCount(6);
    await expect(itemNames(page)).toHaveText(expectedNames(FIXTURE_CATEGORIES.adhesives, { brands: ["ceresit", "knauf"] }));
  });
});

test.describe("browser history (FR-003)", () => {
  test.use({ viewport: DESKTOP_VIEWPORT });

  test("Back restores the previous list and unticks the filter", async ({ page }) => {
    await gotoHydrated(page, izolacijaPath);
    const sidebar = page.getByRole("region", { name: "Filteri" });
    await sidebar.getByLabel("Sakrij nedostupne").check();
    await expect.poll(() => query(page).get("dostupno"), NAV).toBe("1");
    await page.goBack();
    await expect.poll(() => query(page).has("dostupno"), NAV).toBe(false);
    await expect(sidebar.getByLabel("Sakrij nedostupne")).not.toBeChecked();
    await expect(itemNames(page)).toHaveText(expectedNames(IZOLACIJA), NAV);
  });
});

test.describe("flow 2: a flagged product (US-003, FR-017)", () => {
  test.use({ viewport: PHONE_VIEWPORT });
  const flagged = placeholderProducts.find((p) => p.outOfStock && p.categoryId === categoryId(IZOLACIJA))!;

  test("shows the badge and a call link instead of the stepper, and stays searchable", async ({ page }) => {
    await page.goto(`/pretraga?q=${encodeURIComponent(flagged.sku)}`);
    const item = items(page).filter({ hasText: flagged.name });
    await expect(item).toHaveCount(1);
    await expect(item).toContainText("Nema na stanju");
    await expect(item.getByRole("textbox")).toHaveCount(0);
    await expect(item.getByRole("button", { name: /Dodaj u zahtev/ })).toHaveCount(0);
    const call = item.getByRole("link", { name: /Pozovite za dostupnost/ });
    await expect(call).toHaveAttribute("href", TEL_HREF);
    await expectTapTarget(call, "Pozovite za dostupnost");
  });
});

test.describe("flow 3: search without diacritics (US-001)", () => {
  test.use({ viewport: PHONE_VIEWPORT });

  const cases: [string, string][] = [
    ["celicni cekic", FIXTURE_PRODUCTS.steelHammer.name],
    ["cem-001", FIXTURE_PRODUCTS.portlandCement.name],
    ["ceresit cm 11", "Lepak za pločice CM 11"],
    ["djubrivo", FIXTURE_PRODUCTS.fertiliser.name],
  ];
  for (const [q, name] of cases) {
    test(`"${q}" finds ${name}`, async ({ page }) => {
      await page.goto("/");
      // The header field; the home hero has a second, differently named one (FR-120).
      const search = page.getByRole("search", { name: "Pretraga sajta" }).getByRole("searchbox", { name: "Pretraga proizvoda" });
      await search.fill(q);
      await search.press("Enter");
      await expect(page).toHaveURL(/\/pretraga\?q=/);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(q);
      await expect(itemNames(page).filter({ hasText: name })).toHaveCount(1);
    });
  }

  test('a one-character query shows "Unesite najmanje 2 znaka" and no list', async ({ page }) => {
    await page.goto("/pretraga?q=a");
    await expect(page.getByText("Unesite najmanje 2 znaka")).toBeVisible();
    await expect(page.getByTestId("product-list")).toHaveCount(0);
  });

  test("no results shows category links and the call text", async ({ page }) => {
    await page.goto("/pretraga?q=xyzzy");
    await expect(page.getByText("Niste našli? Pozovite nas")).toBeVisible();
    await expect(page.locator("main").getByRole("link", { name: /000 0000/ })).toHaveAttribute("href", TEL_HREF);
    const topLevel = placeholderCategories.filter((c) => c.parentId === null);
    await expect(page.getByRole("navigation", { name: "Pogledajte kategorije" }).getByRole("link")).toHaveCount(topLevel.length);
    expect(await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze().then((r) => r.violations)).toEqual([]);
  });
});

test.describe("quick add from the list (US-003, FR-016, FR-019)", () => {
  test.use({ viewport: PHONE_VIEWPORT });

  test("adding 10 then 5 gives one line of 15 kom; toast and header count, drawer closed", async ({ page }) => {
    const cement = FIXTURE_PRODUCTS.portlandCement;
    await gotoHydrated(page, `/pretraga?q=${cement.sku}`);
    const item = items(page).filter({ hasText: cement.name });
    await expect(item).toContainText(`${cement.sku}`);
    await expect(item).toContainText("vreća 25 kg");
    await expect(item).toContainText("850 RSD / kom");

    await item.getByRole("textbox").fill("10");
    await item.getByRole("button", { name: /Dodaj u zahtev/ }).click();
    await expect(page.locator("[data-sonner-toast]").first()).toContainText(`${cement.name} — 10 kom`);
    await expect(page.getByTestId("cart-count")).toHaveText(/1$/);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    // The field is back at its start value for the next add.
    await expect(item.getByRole("textbox")).toHaveValue("1");

    await item.getByRole("textbox").fill("5");
    await item.getByRole("button", { name: /Dodaj u zahtev/ }).click();
    await expect.poll(async () => (await storedLines(page)).map((line) => line.quantity)).toEqual([15]);
    await expect(page.getByTestId("cart-count")).toHaveText(/1$/);
  });

  test("a decimal 2,5 m² is stored and prices to 3.128 RSD", async ({ page }) => {
    const tiles = FIXTURE_PRODUCTS.ceramicTiles;
    await gotoHydrated(page, `/pretraga?q=${tiles.sku}`);
    const item = items(page).filter({ hasText: tiles.name });
    await item.getByRole("textbox").fill("2,5");
    await item.getByRole("button", { name: /Dodaj u zahtev/ }).click();
    await expect(page.locator("[data-sonner-toast]").first()).toContainText("2,5 m²");
    await expect.poll(() => storedLines(page)).toMatchObject([{ quantity: 2.5, product: { unit: "m²", price: 1251 } }]);
    // The drawer still holds the old Lovable markup until Phase 5; its total must already be right.
    await page.getByRole("button", { name: /Zahtev/ }).click();
    await expect(page.getByText("3.128 RSD").first()).toBeVisible();
  });

  test("a rejected quantity keeps the previous value and shows the BR-008 message", async ({ page }) => {
    await gotoHydrated(page, `/pretraga?q=${FIXTURE_PRODUCTS.portlandCement.sku}`);
    const item = items(page).first();
    await item.getByRole("textbox").fill("1.200");
    await item.getByRole("button", { name: /Dodaj u zahtev/ }).click();
    await expect(item.getByRole("alert")).toHaveText("Unesite količinu veću od 0, sa najviše 2 decimale (npr. 2,5 ili 1200).");
    await expect(item.getByRole("textbox")).toHaveValue("1");
    expect(await storedLines(page)).toEqual([]);
  });

  test("a product without a photo shows the placeholder; name and image link to the product page", async ({ page }) => {
    const noPhoto = placeholderProducts.find((p) => p.images.length === 0 && !p.outOfStock)!;
    await page.goto(`/pretraga?q=${encodeURIComponent(noPhoto.sku)}`);
    const item = items(page).filter({ hasText: noPhoto.name });
    await expect(item.locator("[role='img']")).toHaveCount(1);
    await expect(item.locator("img")).toHaveCount(0);
    const href = `/proizvodi/${noPhoto.slug}`;
    await expect(item.getByRole("link", { name: noPhoto.name })).toHaveAttribute("href", href);
    await expect(item.locator(`a[href="${href}"]`)).toHaveCount(2);
  });

  test("list controls are at least 44 × 44 px (NFR-016)", async ({ page }) => {
    await gotoHydrated(page, izolacijaPath);
    const item = items(page).filter({ has: page.getByRole("textbox") }).first();
    await expectTapTarget(item.getByRole("button", { name: "Smanji količinu" }), "−");
    await expectTapTarget(item.getByRole("button", { name: "Povećaj količinu" }), "+");
    await expectTapTarget(item.getByRole("textbox"), "quantity field");
    await expectTapTarget(item.getByRole("button", { name: /Dodaj u zahtev/ }), "Dodaj u zahtev");
    await expectTapTarget(filtersButton(page), "Filteri");
    await expectTapTarget(page.getByLabel("Sortiraj"), "Sortiraj");
    await filtersButton(page).click();
    // Measure after the slide-in animation has finished.
    await sheet(page).getByLabel("Cena do").click({ trial: true });
    await expectTapTarget(sheet(page).getByLabel("Cena do"), "Cena do");
    await expectTapTarget(sheet(page).getByRole("button", { name: "Primeni" }), "Primeni");
    await expectTapTarget(sheet(page).locator("label").filter({ hasText: "Sakrij nedostupne" }), "Sakrij nedostupne");
  });

  test("no horizontal scroll and no axe violations at 390 px, closed and with the sheet open", async ({ page }) => {
    // Two axe scans over a 24-product page take most of the default 30 s in Firefox.
    test.slow();
    await gotoHydrated(page, izolacijaPath);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(PHONE_VIEWPORT.width);
    expect((await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze()).violations).toEqual([]);
    await filtersButton(page).click();
    await expect(sheet(page)).toBeVisible();
    // The page behind the sheet was scanned above; this scan covers the open sheet.
    expect((await new AxeBuilder({ page }).include("[role='dialog']").withTags(WCAG_TAGS).analyze()).violations).toEqual([]);
  });
});

test.describe("canonical and noindex (FR-102)", () => {
  const canonical = (page: Page) => page.locator('link[rel="canonical"]');
  const robots = (page: Page) => page.locator('meta[name="robots"]');

  test("page 2 of a category has a canonical link to itself and is indexable", async ({ page }) => {
    await page.goto(`${izolacijaPath}?strana=2`);
    await expect(canonical(page)).toHaveAttribute("href", new RegExp(`${izolacijaPath}\\?strana=2$`));
    await expect(robots(page)).toHaveCount(0);
    await expect(page).toHaveTitle("Izolacija – strana 2 | PREGMAT");
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  });

  test("a sorted category page is noindex, follow", async ({ page }) => {
    await page.goto(`${izolacijaPath}?sort=cena-rastuce`);
    await expect(robots(page)).toHaveAttribute("content", "noindex, follow");
    await expect(canonical(page)).toHaveCount(0);
  });

  test("the search page is noindex, follow", async ({ page }) => {
    await page.goto("/pretraga?q=cement");
    await expect(robots(page)).toHaveAttribute("content", "noindex, follow");
    await expect(page).toHaveTitle("Pretraga: cement | PREGMAT");
  });

  test("an unknown category is a 404", async ({ page }) => {
    const response = await page.goto("/kategorije/ne-postoji");
    expect(response?.status()).toBe(404);
  });
});
