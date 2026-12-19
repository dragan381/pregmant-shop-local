import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { placeholderSettings } from "../data/placeholder/settings";
import { DESKTOP_VIEWPORT, PAGE_TYPES, PHONE_VIEWPORT, WCAG_TAGS, addCementToRequest, cement, gotoHydrated, tabTo } from "./support";

// NFR-015: 0 WCAG 2.2 A/AA findings from axe on home, category, product, search, cart/order and
// contact (here every page type, at 390 px and 1280 px), and the whole order flow by keyboard only.

async function axeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return results.violations.map(({ id, impact, nodes }) => ({ id, impact, targets: nodes.map((node) => node.target.join(" ")) }));
}

for (const viewport of [PHONE_VIEWPORT, DESKTOP_VIEWPORT]) {
  test.describe(`axe at ${viewport.width} px`, () => {
    test.use({ viewport });

    for (const { name, path } of PAGE_TYPES) {
      test(`${name} (${path}) has no WCAG A/AA violations`, async ({ page }) => {
        // Firefox axe over a full list page is slow (Phase 3 note).
        test.slow();
        if (path === "/zahtev") await addCementToRequest(page);
        await gotoHydrated(page, path);
        expect(await axeViolations(page)).toEqual([]);
      });
    }

    test("/kontakt with the map shown has no violations outside the map frame", async ({ page }) => {
      await page.route(/^https:\/\/www\.google\.com\//, (route) =>
        route.fulfill({ status: 200, contentType: "text/html", body: '<!DOCTYPE html><html lang="sr-Latn"><title>Mapa</title></html>' }),
      );
      await gotoHydrated(page, "/kontakt");
      await page.getByRole("button", { name: "Prikaži mapu" }).click();
      await expect(page.getByTestId("map-frame")).toBeVisible();
      // Google's own frame content is not ours to fix; the frame itself (title) is checked.
      const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).exclude('[data-testid="map-frame"]').analyze();
      expect(results.violations).toEqual([]);
      await expect(page.getByTestId("map-frame")).toHaveAttribute("title", "Mapa: lokacija prodavnice");
    });
  });
}

test.describe("keyboard only (NFR-015)", () => {
  test("search → product → add → drawer → /zahtev → form → submit, without the mouse", async ({ page, browserName }) => {
    // Safari moves Tab only between form controls unless "Press Tab to highlight each item" is on;
    // Playwright's WebKit does the same, so links are skipped there. Chromium and Firefox cover it.
    test.skip(browserName === "webkit", "WebKit skips links on Tab by default (Safari setting)");
    test.slow();

    await gotoHydrated(page, "/");
    await tabTo(page, page.getByRole("searchbox", { name: "Pretraga proizvoda" }).first());
    await page.keyboard.type(cement.sku);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/pretraga\?q=/);
    await expect(page.getByTestId("cart-count")).toHaveAttribute("data-hydrated", "true");

    await tabTo(page, page.locator("main").getByRole("link", { name: cement.name }).first());
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(new RegExp(`/proizvodi/${cement.slug}$`));
    await expect(page.getByTestId("cart-count")).toHaveAttribute("data-hydrated", "true");

    const purchase = page.getByRole("region", { name: "Cena i poručivanje" });
    await tabTo(page, purchase.getByRole("button", { name: "Dodaj u zahtev" }));
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("cart-count")).toHaveText(/1$/);

    // Back up to the header, as a keyboard user would.
    await tabTo(page, page.getByRole("button", { name: /^Zahtev/ }), 80, true);
    await page.keyboard.press("Enter");
    const drawer = page.getByTestId("cart-drawer");
    await expect(drawer).toBeVisible();
    await tabTo(page, drawer.getByRole("link", { name: "Pregledaj i pošalji zahtev" }));
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/zahtev$/);

    const form = page.getByRole("form", { name: "Vaši podaci" });
    await tabTo(page, form.getByLabel("Ime i prezime"));
    await page.keyboard.type("Marko Marković");
    await page.keyboard.press("Tab");
    await expect(form.getByLabel("Telefon")).toBeFocused();
    await page.keyboard.type("064 123 4567");
    await tabTo(page, form.getByLabel("Adresa dostave"), 10);
    await page.keyboard.type("Industrijska zona bb, Beograd");
    await tabTo(page, page.getByRole("button", { name: placeholderSettings.submitLabel }), 30);
    await page.keyboard.press("Enter");

    const confirmation = page.getByTestId("order-confirmation");
    await expect(confirmation.getByRole("heading", { level: 1, name: "Zahtev je primljen" })).toBeFocused();
  });
});
