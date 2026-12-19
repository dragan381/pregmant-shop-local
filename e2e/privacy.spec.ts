import { expect, test } from "@playwright/test";
import { PAGE_TYPES, addCementToRequest, gotoHydrated } from "./support";

// NFR-013: no third-party request and no cookie on any page type; fonts and scripts come from the
// site itself. The only allowed third party is the map on /kontakt, after "Prikaži mapu" (US-011).

/** True for requests that never leave the browser or go to the site under test. */
function isFirstParty(url: string, origin: string): boolean {
  return url.startsWith(origin) || url.startsWith("data:") || url.startsWith("blob:");
}

test.describe("privacy (NFR-013)", () => {
  test("no page type sends a third-party request or sets a cookie", async ({ page, context, baseURL }) => {
    test.slow(); // 14 pages in one test
    const origin = new URL(baseURL!).origin;
    const foreign: string[] = [];
    page.on("request", (request) => {
      if (!isFirstParty(request.url(), origin)) foreign.push(`${page.url()} → ${request.url()}`);
    });

    // A line in the request, so /zahtev shows its form and the drawer's check runs.
    await addCementToRequest(page);
    for (const { path } of PAGE_TYPES) {
      await gotoHydrated(page, path);
      await page.waitForLoadState("networkidle");
    }
    await page.getByRole("button", { name: /^Zahtev/ }).click();
    await page.waitForLoadState("networkidle");

    expect(foreign).toEqual([]);
    expect(await context.cookies()).toEqual([]);
  });

  test("fonts are served from the site, not from Google Fonts", async ({ page, baseURL }) => {
    const fonts: string[] = [];
    page.on("request", (request) => {
      if (request.resourceType() === "font") fonts.push(request.url());
    });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    expect(fonts.length).toBeGreaterThan(0);
    for (const url of fonts) expect(url.startsWith(new URL(baseURL!).origin), url).toBe(true);
  });

  test("on /kontakt the only third-party request is the map, and only after 'Prikaži mapu'", async ({ page, baseURL }) => {
    const origin = new URL(baseURL!).origin;
    const foreign: string[] = [];
    page.on("request", (request) => {
      if (!isFirstParty(request.url(), origin)) foreign.push(request.url());
    });
    await page.route(/^https:\/\/www\.google\.com\//, (route) =>
      route.fulfill({ status: 200, contentType: "text/html", body: "<!DOCTYPE html><title>Mapa</title>" }),
    );

    await gotoHydrated(page, "/kontakt");
    await page.waitForLoadState("networkidle");
    expect(foreign).toEqual([]);

    await page.getByRole("button", { name: "Prikaži mapu" }).click();
    await expect(page.getByTestId("map-frame")).toBeVisible();
    await expect.poll(() => foreign.length).toBeGreaterThan(0);
    for (const url of foreign) expect(url, url).toMatch(/^https:\/\/www\.google\.com\/maps\/embed\?/);
  });
});
