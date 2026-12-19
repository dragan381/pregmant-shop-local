import { expect, test } from "@playwright/test";
import { DESKTOP_VIEWPORT, PAGE_TYPES, PHONE_VIEWPORT, SMALL_PHONE_VIEWPORT, addCementToRequest, expectNoHorizontalScroll, gotoHydrated } from "./support";

// NFR-019: every page type works at 360 px (the narrowest supported width), 390 px and 1280 px with
// no horizontal scrolling, in Chromium, Firefox and WebKit (the three Playwright projects). /zahtev
// is checked with a line in the request.

for (const viewport of [SMALL_PHONE_VIEWPORT, PHONE_VIEWPORT, DESKTOP_VIEWPORT]) {
  test.describe(`at ${viewport.width} px`, () => {
    test.use({ viewport });

    test("no page type scrolls horizontally, and each has one h1", async ({ page }) => {
      test.slow(); // 14 pages in one test
      await addCementToRequest(page);
      for (const { name, path } of PAGE_TYPES) {
        await gotoHydrated(page, path);
        await expect(page.getByRole("heading", { level: 1 }), name).toHaveCount(1);
        await expectNoHorizontalScroll(page, name);
      }
    });

    test("the open request drawer does not scroll horizontally", async ({ page }) => {
      await addCementToRequest(page);
      await page.getByRole("button", { name: /^Zahtev/ }).click();
      await expect(page.getByTestId("cart-drawer")).toBeVisible();
      await expectNoHorizontalScroll(page, "the drawer");
    });
  });
}
