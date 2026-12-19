import { expect, type Locator, type Page } from "@playwright/test";
import { FIXTURE_CATEGORIES, FIXTURE_PRODUCTS, placeholderProducts } from "../data/placeholder";
import type { CatalogProduct } from "../lib/catalog/types";

// Shared by the Phase 6 specs (a11y, info, layout, privacy). The older specs keep their own helpers.

export const SMALL_PHONE_VIEWPORT = { width: 360, height: 780 };
export const PHONE_VIEWPORT = { width: 390, height: 844 };
export const DESKTOP_VIEWPORT = { width: 1280, height: 800 };
export const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
export const TEL_HREF = "tel:+381110000000";
export const NAV = { timeout: 15_000 };

export function productBySku(sku: string): CatalogProduct {
  const product = placeholderProducts.find((p) => p.sku === sku);
  if (!product) throw new Error(`No placeholder product ${sku}`);
  return product;
}

export const cement = productBySku(FIXTURE_PRODUCTS.portlandCement.sku);
export const longestProduct = placeholderProducts.reduce((a, b) => (a.name.length >= b.name.length ? a : b));

export const INFO_PAGES = [
  { path: "/kontakt", title: "Kontakt" },
  { path: "/o-nama", title: "O nama" },
  { path: "/dostava", title: "Dostava i preuzimanje" },
  { path: "/reklamacije", title: "Reklamacije" },
  { path: "/uslovi-kupovine", title: "Uslovi kupovine" },
  { path: "/privatnost", title: "Politika privatnosti" },
] as const;

/** One page of every type a visitor reaches (NFR-013, NFR-015, NFR-019). */
export const PAGE_TYPES = [
  { name: "home", path: "/" },
  { name: "category", path: `/kategorije/${FIXTURE_CATEGORIES.thirtyProducts}` },
  { name: "product", path: `/proizvodi/${cement.slug}` },
  { name: "product with a long name", path: `/proizvodi/${longestProduct.slug}` },
  { name: "search", path: "/pretraga?q=cement" },
  { name: "promotions", path: "/akcije" },
  { name: "request", path: "/zahtev" },
  ...INFO_PAGES.map(({ path, title }) => ({ name: title, path })),
  { name: "not found", path: "/proizvodi/ne-postoji" },
] as const;

export async function gotoHydrated(page: Page, url: string) {
  await page.goto(url);
  await expect(page.getByTestId("cart-count")).toHaveAttribute("data-hydrated", "true");
}

export async function expectNoHorizontalScroll(page: Page, label: string) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, `horizontal overflow in px on ${label}`).toBeLessThanOrEqual(0);
}

export async function expectTapTarget(locator: Locator, name: string) {
  const box = await locator.boundingBox();
  expect(box, `${name} is rendered`).not.toBeNull();
  expect(box!.width, `${name} width`).toBeGreaterThanOrEqual(44);
  expect(box!.height, `${name} height`).toBeGreaterThanOrEqual(44);
}

/** Adds one product to the request through the product page, so `/zahtev` has a line. */
export async function addCementToRequest(page: Page) {
  await gotoHydrated(page, `/proizvodi/${cement.slug}`);
  await page.getByRole("region", { name: "Cena i poručivanje" }).getByRole("button", { name: "Dodaj u zahtev" }).click();
  await expect(page.getByTestId("cart-count")).toHaveText(/1$/);
}

/**
 * Presses Tab (or Shift+Tab with `backwards`) until `target` has focus, as a keyboard-only visitor
 * would (NFR-015). Fails after `max` presses, so a control the keyboard cannot reach fails the test.
 */
export async function tabTo(page: Page, target: Locator, max = 80, backwards = false) {
  for (let presses = 0; presses < max; presses += 1) {
    if (await target.evaluate((element) => element === document.activeElement)) return;
    await page.keyboard.press(backwards ? "Shift+Tab" : "Tab");
  }
  throw new Error(`Not reachable with ${max} Tab presses`);
}
