import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { placeholderCategories } from "../data/placeholder/categories";
import { placeholderSettings } from "../data/placeholder/settings";

// US-009, FR-027, FR-037, FR-058, FR-060 to FR-063, NFR-016. The shell is the same on every page;
// the home page is the only page until Phase 3.

const PHONE_VIEWPORT = { width: 390, height: 844 };
const SMALL_PHONE_VIEWPORT = { width: 360, height: 780 };
const DESKTOP_VIEWPORT = { width: 1280, height: 800 };
const TEL_HREF = "tel:+381110000000";
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const header = (page: Page) => page.locator("header").first();
const searchField = (page: Page) => header(page).getByRole("searchbox", { name: "Pretraga proizvoda" });
const callLink = (page: Page) => header(page).getByRole("link", { name: /^Pozovite / });
const cartButton = (page: Page) => header(page).getByRole("button", { name: /Zahtev/ });

const categoryHrefs = placeholderCategories.map((category) => `/kategorije/${category.slug}`).sort();

/**
 * The hrefs of all links matched by `links`. One getAttribute per link instead of `evaluateAll`,
 * which crashes the Firefox page inside the open Radix sheet (Playwright 1.65; `page.evaluate`
 * and `getAttribute` work on the same DOM).
 */
async function hrefsOf(links: Locator): Promise<string[]> {
  const hrefs = await Promise.all((await links.all()).map((link) => link.getAttribute("href")));
  return hrefs.map((href) => href ?? "").sort();
}

async function expectTapTarget(locator: Locator, name: string) {
  const box = await locator.boundingBox();
  expect(box, `${name} is rendered`).not.toBeNull();
  expect(box!.width, `${name} width`).toBeGreaterThanOrEqual(44);
  expect(box!.height, `${name} height`).toBeGreaterThanOrEqual(44);
}

test.describe("on a 390 px phone", () => {
  test.use({ viewport: PHONE_VIEWPORT });

  test("the header with search, call and cart stays visible after scrolling to the bottom", async ({ page }) => {
    // A full category page is the longest page of the shop (Phase 3).
    await page.goto("/kategorije/izolacija");
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(page.locator("footer")).toBeInViewport();
    await expect(header(page).getByRole("link", { name: "PREGMAT" })).toBeInViewport();
    await expect(searchField(page)).toBeInViewport();
    await expect(callLink(page)).toBeInViewport();
    await expect(cartButton(page)).toBeInViewport();
    await expect(cartButton(page)).toContainText("Zahtev");
    await expect(page.getByTestId("cart-count")).toHaveText(/0$/);
  });

  test("the call button dials the shop's number from the settings", async ({ page }) => {
    await page.goto("/");
    await expect(callLink(page)).toHaveAttribute("href", TEL_HREF);
  });

  test("header controls are at least 44 × 44 px (NFR-016)", async ({ page }) => {
    await page.goto("/");
    await expectTapTarget(header(page).getByRole("button", { name: "Meni" }), "menu");
    await expectTapTarget(searchField(page), "search field");
    await expectTapTarget(header(page).getByRole("button", { name: "Pretraži" }), "search button");
    await expectTapTarget(callLink(page), "call");
    await expectTapTarget(cartButton(page), "cart");
  });

  test("the sticky header does not cover a focused field (WCAG 2.4.11)", async ({ page }) => {
    await page.goto("/");
    const headerBox = await header(page).boundingBox();
    const padding = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop));
    expect(padding).toBeGreaterThanOrEqual(Math.floor(headerBox!.height));
  });

  test("the menu sheet lists every category and closes with Escape", async ({ page }) => {
    await page.goto("/");
    await header(page).getByRole("button", { name: "Meni" }).click();
    const sheet = page.getByRole("dialog", { name: "Kategorije" });
    await expect(sheet).toBeVisible();
    expect(await hrefsOf(sheet.getByRole("navigation", { name: "Kategorije proizvoda" }).getByRole("link"))).toEqual(categoryHrefs);
    await expectTapTarget(sheet.getByRole("link", { name: "Cement i malteri", exact: true }), "menu link");
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
  });

  test("search submits to /pretraga with the query", async ({ page }) => {
    await page.goto("/");
    await searchField(page).fill("cement");
    await searchField(page).press("Enter");
    await expect(page).toHaveURL(/\/pretraga\?q=cement$/);
  });

  test("the cart control opens the request drawer", async ({ page }) => {
    await page.goto("/");
    await cartButton(page).click();
    await expect(page.getByRole("dialog", { name: "Zahtev (0)" })).toBeVisible();
  });
});

test.describe("on any page", () => {
  test("the trust bar shows the 4 items from the settings, directly below the header", async ({ page }) => {
    await page.goto("/");
    const bar = page.getByRole("region", { name: "Prednosti kupovine" });
    await expect(bar.getByRole("listitem")).toHaveText(placeholderSettings.trustBar);
    const headerBox = await header(page).boundingBox();
    const barBox = await bar.boundingBox();
    expect(Math.abs(barBox!.y - (headerBox!.y + headerBox!.height))).toBeLessThanOrEqual(1);
  });

  test("the header count shows lines, not quantities (FR-037)", async ({ page }) => {
    await page.goto("/");
    const count = page.getByTestId("cart-count");
    const addButtons = page.getByTestId("promo-list").getByRole("button", { name: "Dodaj u zahtev" });
    await addButtons.nth(0).click();
    await expect(count).toHaveText(/1$/);
    await addButtons.nth(0).click();
    await expect(count).toHaveText(/1$/);
    await addButtons.nth(1).click();
    await expect(count).toHaveText(/2$/);
  });

  test("the footer shows the company data from the settings (FR-062)", async ({ page }) => {
    await page.goto("/");
    const footer = page.locator("footer");
    const s = placeholderSettings;
    for (const text of [s.companyName, s.seatAddress, s.shopAddress, s.companyRegNo, s.pib, s.phone, s.email, s.workingHours]) {
      await expect(footer).toContainText(text);
    }
    await expect(footer).toContainText("Matični broj");
    await expect(footer).toContainText("PIB");
    await expect(footer.getByRole("link", { name: s.phone })).toHaveAttribute("href", TEL_HREF);
    await expect(footer.getByRole("link", { name: s.email })).toHaveAttribute("href", `mailto:${s.email}`);
    for (const name of ["Kontakt", "Dostava i preuzimanje", "Reklamacije", "Uslovi kupovine", "Politika privatnosti", "O nama"]) {
      await expect(footer.getByRole("link", { name, exact: true })).toBeVisible();
    }
  });

  test("there is no ad space (FR-063) and no third-party request (NFR-013)", async ({ page }) => {
    const foreignHosts = new Set<string>();
    page.on("request", (request) => {
      const url = new URL(request.url());
      if (!["localhost", "127.0.0.1"].includes(url.hostname) && url.protocol.startsWith("http")) foreignHosts.add(url.hostname);
    });
    await page.goto("/");
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    // A "no request" check needs a time window: after load, give lazy content a moment to ask.
    await page.waitForLoadState("load");
    await page.waitForTimeout(1_000);
    await expect(page.getByText("Reklamni prostor")).toHaveCount(0);
    expect([...foreignHosts]).toEqual([]);
  });
});

test.describe("on a 360 px phone", () => {
  test.use({ viewport: SMALL_PHONE_VIEWPORT });

  test("menu, wordmark, call and cart fit on one row above the search field", async ({ page }) => {
    await page.goto("/");
    const rowTops = await Promise.all(
      [header(page).getByRole("button", { name: "Meni" }), header(page).getByRole("link", { name: "PREGMAT" }), callLink(page), cartButton(page)].map(
        async (locator) => (await locator.boundingBox())!.y,
      ),
    );
    const searchTop = (await searchField(page).boundingBox())!.y;
    for (const top of rowTops) expect(top).toBeLessThan(searchTop - 30);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  });
});

test("every category link of the menus opens a category page with its name as h1 (FR-001)", async ({ request }) => {
  const decode = (html: string) =>
    html.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#x27;/g, "'");
  for (const category of placeholderCategories) {
    const response = await request.get(`/kategorije/${category.slug}`);
    expect(response.status(), category.slug).toBe(200);
    const h1 = /<h1[^>]*>([^<]*)<\/h1>/.exec(await response.text());
    expect(h1 && decode(h1[1]), category.slug).toBe(category.name);
  }
});

test.describe("on a 1280 px desktop", () => {
  test.use({ viewport: DESKTOP_VIEWPORT });

  test("the category menu is a desktop menu with every category link", async ({ page }) => {
    await page.goto("/");
    await expect(header(page).getByRole("button", { name: "Meni" })).toBeHidden();
    await header(page).getByRole("button", { name: "Sve kategorije" }).click();
    const nav = header(page).getByRole("navigation", { name: "Glavna navigacija" });
    const menuLinks = nav.locator('a[href^="/kategorije/"]');
    await expect(menuLinks.first()).toBeVisible();
    expect(await hrefsOf(menuLinks)).toEqual(categoryHrefs);
    await page.keyboard.press("Escape");
    await expect(menuLinks.first()).toBeHidden();
    await expect(header(page).getByRole("button", { name: "Sve kategorije" })).toBeFocused();
  });

  test("a category menu link opens its category page", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("cart-count")).toHaveAttribute("data-hydrated", "true");
    await header(page).getByRole("button", { name: "Sve kategorije" }).click();
    await header(page).getByRole("link", { name: "Izolacija", exact: true }).click();
    await expect(page).toHaveURL(/\/kategorije\/izolacija$/, { timeout: 15_000 });
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Izolacija");
  });

  test("the phone number is visible next to the call icon", async ({ page }) => {
    await page.goto("/");
    await expect(callLink(page)).toContainText(placeholderSettings.phone);
  });
});

test.describe("accessibility (axe, WCAG 2.2 A/AA)", () => {
  const violations = async (page: Page, include: string[]) => {
    let builder = new AxeBuilder({ page }).withTags(WCAG_TAGS);
    for (const selector of include) builder = builder.include(selector);
    const results = await builder.analyze();
    return results.violations.map((violation) => `${violation.id}: ${violation.nodes.length}`);
  };

  test("the closed shell at 390 px", async ({ page }) => {
    await page.setViewportSize(PHONE_VIEWPORT);
    await page.goto("/");
    expect(await violations(page, ["header", '[aria-label="Prednosti kupovine"]', "footer"])).toEqual([]);
  });

  test("the open menu sheet at 390 px", async ({ page }) => {
    await page.setViewportSize(PHONE_VIEWPORT);
    await page.goto("/");
    await header(page).getByRole("button", { name: "Meni" }).click();
    await expect(page.getByRole("dialog", { name: "Kategorije" })).toBeVisible();
    expect(await violations(page, ['[role="dialog"]'])).toEqual([]);
  });

  test("the open category menu at 1280 px", async ({ page }) => {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    await page.goto("/");
    await header(page).getByRole("button", { name: "Sve kategorije" }).click();
    await expect(header(page).locator('a[href^="/kategorije/"]').first()).toBeVisible();
    expect(await violations(page, ["header"])).toEqual([]);
  });
});
