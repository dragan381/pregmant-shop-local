import { expect, test, type Page } from "@playwright/test";
import { placeholderCategories } from "../data/placeholder/categories";
import { placeholderSettings } from "../data/placeholder/settings";
import { INFO_PAGES, TEL_HREF } from "./support";

// Phase 6: info and legal pages (US-011; FR-066 to FR-071, FR-129) and the Serbian not-found
// page (US-009, FR-064).

const GOOGLE = /^https:\/\/www\.google\.com\//;
const topLevelCategories = placeholderCategories.filter((c) => c.parentId === null);

/** Answers Google with an empty page, so the test never depends on the network. */
async function stubGoogle(page: Page): Promise<string[]> {
  const requested: string[] = [];
  await page.route(GOOGLE, async (route) => {
    requested.push(route.request().url());
    await route.fulfill({ status: 200, contentType: "text/html", body: "<!DOCTYPE html><title>Mapa</title>" });
  });
  return requested;
}

test.describe("info and legal pages (US-011)", () => {
  test("each page loads with a unique title, one h1 and breadcrumbs", async ({ page }) => {
    const titles = new Set<string>();
    for (const { path, title } of INFO_PAGES) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(200);
      await expect(page).toHaveTitle(`${title} | PREGMAT`);
      titles.add(await page.title());
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
      await expect(page.getByRole("navigation", { name: "Putanja" }).getByRole("link", { name: "Početna" })).toBeVisible();
      await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /.{50,}/);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`${path}$`));
    }
    expect(titles.size).toBe(INFO_PAGES.length);
  });

  test("the footer links open every info page", async ({ page }) => {
    await page.goto("/");
    for (const { path, title } of INFO_PAGES) {
      await page.locator("footer").getByRole("link", { name: title, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    }
  });

  test("/dostava: area, pickup, price 'po dogovoru' and agreement by phone (FR-129)", async ({ page }) => {
    await page.goto("/dostava");
    const main = page.locator("main");
    await expect(main.getByRole("heading", { name: "Područje isporuke" })).toBeVisible();
    await expect(main.getByRole("heading", { name: "Preuzimanje u prodavnici" })).toBeVisible();
    await expect(main).toContainText("po dogovoru");
    await expect(main).toContainText("Isporuka i njena cena se dogovaraju telefonom za svaku porudžbinu.");
  });

  test("/reklamacije names the 8-day reply and the 15-day resolution (FR-069)", async ({ page }) => {
    await page.goto("/reklamacije");
    const main = page.locator("main");
    await expect(main.getByRole("heading", { name: "Gde i kako se podnosi reklamacija" })).toBeVisible();
    await expect(main).toContainText("u roku od 8 dana");
    await expect(main).toContainText("u roku od 15 dana");
  });

  test("/uslovi-kupovine and /privatnost cover the required topics (FR-070, FR-071)", async ({ page }) => {
    await page.goto("/uslovi-kupovine");
    for (const heading of ["Zahtev je neobavezujući", "Cene", "Načini plaćanja", "Pravo na odustanak", "Vansudsko rešavanje sporova"]) {
      await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible();
    }
    await page.goto("/privatnost");
    for (const heading of ["Ko obrađuje podatke", "Svrha i pravni osnov", "Kome dostavljamo podatke", "Koliko dugo čuvamo podatke", "Vaša prava"]) {
      await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible();
    }
    await expect(page.getByRole("link", { name: "www.poverenik.rs" })).toHaveAttribute("rel", "noopener noreferrer");
  });

  test("every draft is marked for the client's approval (BR-014, Q-16)", async ({ page }) => {
    for (const path of ["/dostava", "/reklamacije", "/uslovi-kupovine", "/privatnost"]) {
      await page.goto(path);
      await expect(page.locator("main")).toContainText("[PLACEHOLDER: tekst za odobrenje klijenta]");
    }
  });
});

test.describe("/kontakt (FR-068)", () => {
  test("shows the address, a call link, a mail link, the working hours and a Google Maps link", async ({ page }) => {
    await page.goto("/kontakt");
    const shop = page.locator("main").getByRole("region", { name: "Prodavnica" });
    const s = placeholderSettings;
    await expect(shop).toContainText(s.shopAddress);
    await expect(shop).toContainText(s.workingHours);
    await expect(shop.getByRole("link", { name: s.phone })).toHaveAttribute("href", TEL_HREF);
    await expect(shop.getByRole("link", { name: "Pozovite" })).toHaveAttribute("href", TEL_HREF);
    await expect(shop.getByRole("link", { name: s.email })).toHaveAttribute("href", `mailto:${s.email}`);
    const maps = shop.getByRole("link", { name: /Otvori u Google mapama/ });
    await expect(maps).toHaveAttribute("href", /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=/);
    await expect(maps).toHaveAttribute("target", "_blank");
    await expect(maps).toHaveAttribute("rel", "noopener noreferrer");
  });

  test("the contact block comes before the page text", async ({ page }) => {
    await page.goto("/kontakt");
    const shopBox = await page.locator("main").getByRole("region", { name: "Prodavnica" }).boundingBox();
    const textBox = await page.getByRole("heading", { name: "Poručivanje telefonom" }).boundingBox();
    expect(shopBox!.y).toBeLessThan(textBox!.y);
  });

  test("no map is requested until 'Prikaži mapu' is activated; then it is shown (US-011, NFR-013)", async ({ page }) => {
    const requested = await stubGoogle(page);
    await page.goto("/kontakt");
    await page.waitForLoadState("networkidle");
    await expect(page.getByTestId("map-frame")).toHaveCount(0);
    expect(requested).toEqual([]);

    await page.getByRole("button", { name: "Prikaži mapu" }).click();
    const frame = page.getByTestId("map-frame");
    await expect(frame).toBeVisible();
    await expect(frame).toHaveAttribute("src", /^https:\/\/www\.google\.com\/maps\/embed\?/);
    await expect(frame).toBeFocused();
    await expect.poll(() => requested.length).toBeGreaterThan(0);
    expect(requested.every((url) => url.startsWith("https://www.google.com/maps/embed?"))).toBe(true);
  });

  test("the map box keeps its size when the map loads (no layout shift)", async ({ page }) => {
    await stubGoogle(page);
    await page.goto("/kontakt");
    const box = page.getByTestId("map-box");
    const before = await box.boundingBox();
    await page.getByRole("button", { name: "Prikaži mapu" }).click();
    await expect(page.getByTestId("map-frame")).toBeVisible();
    const after = await box.boundingBox();
    expect(Math.abs(after!.height - before!.height)).toBeLessThanOrEqual(1);
  });
});

test.describe("not-found page (US-009, FR-064)", () => {
  for (const path of ["/proizvodi/ne-postoji", "/kategorije/ne-postoji", "/ova-stranica-ne-postoji"]) {
    test(`${path} answers 404 with the Serbian page, search and category links`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(404);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Stranica nije pronađena");
      await expect(page).toHaveTitle("Stranica nije pronađena | PREGMAT");
      expect(await page.locator('meta[name="robots"][content*="noindex"]').count()).toBeGreaterThan(0);
      const search = page.getByRole("search", { name: "Pretraga na stranici greške" });
      await expect(search.getByRole("searchbox")).toBeVisible();
      const categories = page.getByRole("navigation", { name: "Pogledajte kategorije" }).getByRole("link");
      await expect(categories).toHaveCount(topLevelCategories.length);
      await expect(page.locator("main").getByRole("link", { name: placeholderSettings.phone })).toHaveAttribute("href", TEL_HREF);
    });
  }

  test("searching from the not-found page opens the results", async ({ page }) => {
    await page.goto("/proizvodi/ne-postoji");
    const search = page.getByRole("search", { name: "Pretraga na stranici greške" });
    await search.getByRole("searchbox").fill("cement");
    await search.getByRole("button", { name: "Pretraži" }).click();
    await expect(page).toHaveURL(/\/pretraga\?q=cement$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("cement");
  });
});
