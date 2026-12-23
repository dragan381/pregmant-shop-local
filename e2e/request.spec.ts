import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { FIXTURE_CATEGORIES, FIXTURE_PRODUCTS, placeholderProducts } from "../data/placeholder";
import { placeholderSettings } from "../data/placeholder/settings";
import type { CatalogProduct } from "../lib/catalog/types";

// Phase 5: cart drawer and /zahtev (US-003, US-005, US-006; FR-033 to FR-044, FR-051, FR-055,
// FR-106 to FR-108, FR-126, FR-130; NFR-015, NFR-016, NFR-023 flow 1 to the submit).

const PHONE_VIEWPORT = { width: 390, height: 844 };
const TEL_HREF = "tel:+381110000000";
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const CART_KEY = "pregmat.zahtev";
const NAV = { timeout: 15_000 };
const ORDER_NUMBER = /^(TEST-0001|PG-\d{4}-\d{6})$/;

function bySku(sku: string): CatalogProduct {
  const product = placeholderProducts.find((p) => p.sku === sku);
  if (!product) throw new Error(`No placeholder product ${sku}`);
  return product;
}

const cement = bySku(FIXTURE_PRODUCTS.portlandCement.sku);
const tiles = bySku(FIXTURE_PRODUCTS.ceramicTiles.sku);
const flagged = placeholderProducts.find((p) => p.outOfStock)!;
const UNKNOWN_ID = "199999";

interface SeedLine {
  product: CatalogProduct;
  quantity: number;
  /** A stored price that differs from the current one (FR-036 price notice). */
  storedPrice?: number;
  /** A product id the catalogue does not have (deleted or in "Nacrt"). */
  id?: string;
}

/** Writes a stored cart (FR-035 format) and reloads, as if the visitor came back later. */
async function seedCart(page: Page, lines: SeedLine[], path = "/zahtev") {
  await page.goto("/kategorije/" + FIXTURE_CATEGORIES.thirtyProducts);
  await page.evaluate(
    ({ key, stored }) => window.localStorage.setItem(key, JSON.stringify({ version: 1, savedAt: Date.now(), lines: stored })),
    {
      key: CART_KEY,
      stored: lines.map(({ product, quantity, storedPrice, id }) => ({
        productId: id ?? product.id,
        quantity,
        product: {
          sku: product.sku,
          slug: product.slug,
          name: product.name,
          brand: product.brand,
          unit: product.unit,
          packaging: product.packaging,
          price: storedPrice ?? product.price,
          quantityStep: product.quantityStep,
          imageUrl: product.images[0]?.url ?? null,
        },
      })),
    },
  );
  await gotoHydrated(page, path);
}

async function gotoHydrated(page: Page, url: string) {
  await page.goto(url);
  await expect(page.getByTestId("cart-count")).toHaveAttribute("data-hydrated", "true");
}

const cartButton = (page: Page) => page.getByRole("button", { name: /^Zahtev/ });
const drawer = (page: Page) => page.getByRole("dialog", { name: /^Zahtev \(/ });
const cartLine = (scope: Page | Locator, name: string) => scope.getByTestId("cart-line").filter({ hasText: name });
const requestForm = (page: Page) => page.getByRole("form", { name: "Vaši podaci" });
const submitButton = (page: Page) => page.getByRole("button", { name: placeholderSettings.submitLabel });
const total = (scope: Page | Locator) => scope.getByTestId("cart-total");
const removeButton = (scope: Page | Locator, productId: string) =>
  scope.locator(`[data-product-id="${productId}"]`).getByRole("button", { name: /^Ukloni/ });

async function fillRequiredFields(page: Page) {
  const form = requestForm(page);
  await form.getByLabel("Ime i prezime").fill("Marko Marković");
  await form.getByLabel("Telefon").fill("064 123 4567");
  await form.getByLabel("Adresa dostave").fill("Industrijska zona bb, Beograd");
}

/** Server Action calls of the page: POSTs carrying the `next-action` header. */
function countActions(page: Page): () => number {
  let count = 0;
  page.on("request", (request) => {
    if (request.method() === "POST" && request.headers()["next-action"] !== undefined) count += 1;
  });
  return () => count;
}

async function expectTapTarget(locator: Locator, name: string) {
  const box = await locator.boundingBox();
  expect(box, `${name} is rendered`).not.toBeNull();
  expect(box!.width, `${name} width`).toBeGreaterThanOrEqual(44);
  expect(box!.height, `${name} height`).toBeGreaterThanOrEqual(44);
}

test.describe("cart drawer (US-005, FR-033 to FR-038)", () => {
  test("the cart survives a reload with the total 8.500 RSD", async ({ page }) => {
    await gotoHydrated(page, `/pretraga?q=${cement.sku}`);
    const item = page.getByTestId("product-list").getByRole("article").filter({ hasText: cement.name });
    await item.getByRole("textbox").fill("10");
    await item.getByRole("button", { name: /Dodaj u zahtev/ }).click();
    await expect(page.getByTestId("cart-count")).toHaveText(/1$/);

    await page.reload();
    await expect(page.getByTestId("cart-count")).toHaveAttribute("data-hydrated", "true");
    await cartButton(page).click();
    await expect(cartLine(drawer(page), cement.name).getByRole("textbox")).toHaveValue("10");
    await expect(total(drawer(page))).toHaveText("8.500 RSD");
  });

  test("a changed price is named with the new price and used in the total", async ({ page }) => {
    await seedCart(page, [{ product: cement, quantity: 10, storedPrice: 800 }], "/");
    await cartButton(page).click();
    await expect(drawer(page).getByTestId("price-changed")).toHaveText(`Cena proizvoda ${cement.name} je promenjena na 850 RSD.`);
    await expect(total(drawer(page))).toHaveText("8.500 RSD");
  });

  test("flagged and unavailable lines are marked and left out of the total", async ({ page }) => {
    await seedCart(
      page,
      [
        { product: cement, quantity: 10 },
        { product: flagged, quantity: 2 },
        { product: cement, quantity: 1, id: UNKNOWN_ID },
      ],
      "/",
    );
    await cartButton(page).click();
    const lines = drawer(page).getByTestId("cart-line");
    await expect(lines).toHaveCount(3);
    await expect(drawer(page).locator(`[data-product-id="${flagged.id}"]`)).toContainText("Nema na stanju");
    await expect(drawer(page).locator(`[data-product-id="${UNKNOWN_ID}"]`)).toContainText("Proizvod više nije dostupan");
    await expect(total(drawer(page))).toHaveText("8.500 RSD");
  });

  test("removing one of two products recalculates the total", async ({ page }) => {
    await seedCart(page, [{ product: cement, quantity: 10 }, { product: tiles, quantity: 2.5 }], "/");
    await cartButton(page).click();
    await expect(total(drawer(page))).toHaveText("11.628 RSD");
    await removeButton(drawer(page), tiles.id).click();
    await expect(drawer(page).getByTestId("cart-line")).toHaveCount(1);
    await expect(total(drawer(page))).toHaveText("8.500 RSD");
    await expect(page.getByTestId("cart-count")).toHaveText(/1$/);
    // Focus stays in the list (WCAG 2.4.3): on the remaining row's remove button.
    await expect(removeButton(drawer(page), cement.id)).toBeFocused();
    await removeButton(drawer(page), cement.id).click();
    await expect(drawer(page).getByRole("button", { name: "Nastavi kupovinu" })).toBeFocused();
  });

  test("the stepper changes the quantity and the total", async ({ page }) => {
    await seedCart(page, [{ product: cement, quantity: 10 }], "/");
    await cartButton(page).click();
    const line = cartLine(drawer(page), cement.name);
    await line.getByRole("button", { name: "Povećaj količinu" }).click();
    await expect(total(drawer(page))).toHaveText("9.350 RSD");
    await line.getByRole("textbox").fill("2,5");
    await line.getByRole("textbox").press("Enter");
    await expect(total(drawer(page))).toHaveText("2.125 RSD");
  });

  test("'Isprazni zahtev' asks first, then empties the cart (FR-038)", async ({ page }) => {
    await seedCart(page, [{ product: cement, quantity: 10 }, { product: tiles, quantity: 1 }], "/");
    await cartButton(page).click();
    await drawer(page).getByRole("button", { name: "Isprazni zahtev" }).click();
    const confirm = page.getByRole("alertdialog", { name: "Isprazniti zahtev?" });
    await confirm.getByRole("button", { name: "Odustani" }).click();
    await expect(drawer(page).getByTestId("cart-line")).toHaveCount(2);
    await drawer(page).getByRole("button", { name: "Isprazni zahtev" }).click();
    await confirm.getByRole("button", { name: "Da, isprazni" }).click();
    await expect(drawer(page).getByText("Vaš zahtev je prazan")).toBeVisible();
    await expect(page.getByTestId("cart-count")).toHaveText(/0$/);
    await expect(drawer(page).getByRole("button", { name: "Nastavi kupovinu" })).toBeFocused();
  });

  test("'Isprazni zahtev' on /zahtev moves focus to the page heading", async ({ page }) => {
    await seedCart(page, [{ product: cement, quantity: 10 }]);
    await page.getByRole("main").getByRole("button", { name: "Isprazni zahtev" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Da, isprazni" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Zahtev za porudžbinu" })).toBeFocused();
  });

  test("the drawer is a dialog: Escape closes it and focus returns to the cart control", async ({ page }) => {
    await seedCart(page, [{ product: cement, quantity: 10 }], "/");
    await cartButton(page).focus();
    await page.keyboard.press("Enter");
    await expect(drawer(page)).toBeVisible();
    // The page behind a modal is aria-hidden, so the control is found by CSS while it is open.
    await expect(page.locator("#site-header button", { has: page.getByTestId("cart-count") })).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(drawer(page)).toHaveCount(0);
    await expect(cartButton(page)).toBeFocused();
  });

  test("the drawer link leads to /zahtev", async ({ page }) => {
    await seedCart(page, [{ product: cement, quantity: 10 }], "/");
    await cartButton(page).click();
    await drawer(page).getByRole("link", { name: "Pregledaj i pošalji zahtev" }).click();
    await expect(page).toHaveURL(/\/zahtev$/, NAV);
    await expect(drawer(page)).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1, name: "Zahtev za porudžbinu" })).toBeVisible();
  });

  test("decimal 2,5 m² shows 3.128 RSD in the drawer and on /zahtev (US-003)", async ({ page }) => {
    await seedCart(page, [{ product: tiles, quantity: 2.5 }], "/");
    await cartButton(page).click();
    const line = cartLine(drawer(page), tiles.name);
    await expect(line.getByRole("textbox")).toHaveValue("2,5");
    await expect(line).toContainText("m²");
    await expect(line).toContainText("3.128 RSD");
    await expect(total(drawer(page))).toHaveText("3.128 RSD");
    await page.keyboard.press("Escape");

    await gotoHydrated(page, "/zahtev");
    await expect(cartLine(page.getByRole("main"), tiles.name).getByRole("textbox")).toHaveValue("2,5");
    await expect(total(page)).toHaveText("3.128 RSD");
  });
});

test.describe("/zahtev request form (US-006)", () => {
  test("shows the lines, total and everything required next to the button", async ({ page }) => {
    await seedCart(page, [{ product: cement, quantity: 10 }]);
    await expect(page).toHaveTitle("Zahtev za porudžbinu | PREGMAT");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, follow");
    await expect(cartLine(page.getByRole("main"), cement.name)).toBeVisible();
    await expect(total(page)).toHaveText("8.500 RSD");
    const terms = page.getByTestId("request-terms");
    await expect(terms).toContainText(placeholderSettings.paymentText);
    await expect(terms).toContainText(placeholderSettings.deliveryText);
    await expect(terms).toContainText("Cene su sa PDV-om");
    await expect(terms.getByRole("link", { name: "Uslovi kupovine" })).toHaveAttribute("href", "/uslovi-kupovine");
    await expect(terms.getByRole("link", { name: "Politika privatnosti" })).toHaveAttribute("href", "/privatnost");
    await expect(page.getByTestId("submit-note")).toHaveText(placeholderSettings.submitNote);
    // FR-106: the note sits directly above the button.
    const noteBox = (await page.getByTestId("submit-note").boundingBox())!;
    const buttonBox = (await submitButton(page).boundingBox())!;
    expect(buttonBox.y).toBeGreaterThan(noteBox.y + noteBox.height - 1);
    expect(buttonBox.y - (noteBox.y + noteBox.height)).toBeLessThan(24);
    await expect(submitButton(page)).toHaveText(placeholderSettings.submitLabel);
  });

  test("a valid request shows the confirmation with a number and empties the cart (FR-051)", async ({ page }) => {
    await seedCart(page, [{ product: cement, quantity: 10 }, { product: tiles, quantity: 2.5 }]);
    await fillRequiredFields(page);
    await submitButton(page).click();
    const confirmation = page.getByTestId("order-confirmation");
    await expect(confirmation.getByRole("heading", { level: 1, name: "Zahtev je primljen" })).toBeFocused();
    await expect(confirmation.getByTestId("order-number")).toHaveText(ORDER_NUMBER);
    await expect(confirmation).toContainText("Vaš zahtev je primljen. Kontaktiraćemo vas radi dogovora o ceni, količini i isporuci.");
    await expect(confirmation).toContainText(`${cement.sku}`);
    await expect(confirmation).toContainText("2,5 m²");
    await expect(confirmation.getByTestId("confirmation-total")).toHaveText("11.628 RSD");
    await expect(page.getByTestId("cart-count")).toHaveText(/0$/);
    expect(await page.evaluate((key) => window.localStorage.getItem(key), CART_KEY)).toBeNull();
  });

  test("email is optional and pickup needs no address", async ({ page }) => {
    await seedCart(page, [{ product: cement, quantity: 1 }]);
    const form = requestForm(page);
    await form.getByLabel("Ime i prezime").fill("Marko Marković");
    await form.getByLabel("Telefon").fill("021/123-456");
    await form.getByLabel("Preuzimanje u radnji").check();
    await expect(form.getByLabel("Adresa dostave")).toHaveCount(0);
    await submitButton(page).click();
    await expect(page.getByTestId("order-number")).toHaveText(ORDER_NUMBER);
  });

  test("missing fields show Serbian errors next to the fields and nothing is sent", async ({ page }) => {
    await seedCart(page, [{ product: cement, quantity: 1 }]);
    const actions = countActions(page);
    await submitButton(page).click();
    const form = requestForm(page);
    await expect(form.getByText("Unesite ime i prezime.")).toBeVisible();
    await expect(form.getByText("Unesite broj telefona.")).toBeVisible();
    await expect(form.getByText("Unesite adresu dostave.")).toBeVisible();
    await expect(form.getByLabel("Ime i prezime")).toBeFocused();
    await expect(form.getByLabel("Ime i prezime")).toHaveAccessibleDescription("Unesite ime i prezime.");
    expect(actions()).toBe(0);
  });

  test("a company order needs a 9-digit PIB", async ({ page }) => {
    await seedCart(page, [{ product: cement, quantity: 1 }]);
    await fillRequiredFields(page);
    const form = requestForm(page);
    await form.getByLabel("Poručujem kao firmu").check();
    await form.getByLabel("Naziv firme").fill("[TEST] Firma d.o.o.");
    await form.getByLabel("PIB").fill("12345");
    await submitButton(page).click();
    await expect(form.getByText("PIB mora imati 9 cifara.")).toBeVisible();
  });

  test("a filled honeypot shows the confirmation without a number (FR-044)", async ({ page }) => {
    await seedCart(page, [{ product: cement, quantity: 1 }]);
    await fillRequiredFields(page);
    await page.locator('input[name="website"]').fill("http://spam.example", { force: true });
    await submitButton(page).click();
    const confirmation = page.getByTestId("order-confirmation");
    await expect(confirmation.getByRole("heading", { name: "Zahtev je primljen" })).toBeVisible();
    await expect(confirmation.getByTestId("order-number")).toHaveCount(0);
  });

  test("a failed send keeps the cart and the form and offers the phone (FR-107)", async ({ page }) => {
    await seedCart(page, [{ product: cement, quantity: 10 }]);
    await page.route("**/zahtev", (route) =>
      route.request().method() === "POST" && route.request().headers()["next-action"] !== undefined
        ? route.abort("failed")
        : route.continue(),
    );
    await fillRequiredFields(page);
    await submitButton(page).click();
    const alert = page.getByRole("alert").filter({ hasText: "Zahtev nije poslat. Pokušajte ponovo ili nas pozovite." });
    await expect(alert).toBeVisible();
    await expect(alert.getByRole("link")).toHaveAttribute("href", TEL_HREF);
    await expect(requestForm(page).getByLabel("Ime i prezime")).toHaveValue("Marko Marković");
    await expect(cartLine(page.getByRole("main"), cement.name)).toBeVisible();
    await expect(page.getByTestId("cart-count")).toHaveText(/1$/);
  });

  test("a double tap sends one request (FR-108, client side)", async ({ page }) => {
    await seedCart(page, [{ product: cement, quantity: 1 }]);
    const actions = countActions(page);
    await fillRequiredFields(page);
    // Hold the action, so every further tap lands while the first request is still running.
    let release: () => void = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route("**/zahtev", async (route) => {
      if (route.request().method() === "POST" && route.request().headers()["next-action"] !== undefined) await held;
      await route.continue();
    });
    await submitButton(page).dblclick();
    await expect.poll(actions).toBe(1);
    // While sending the button only looks disabled: a third tap is dropped and focus stays on it.
    const sending = page.getByRole("button", { name: "Šalje se…" });
    await expect(sending).toHaveAttribute("aria-disabled", "true");
    await sending.click({ force: true }); // Playwright waits on aria-disabled; a thumb does not.
    await sending.focus();
    await page.keyboard.press("Enter");
    await expect(sending).toBeFocused();
    release();
    await expect(page.getByTestId("order-number")).toHaveText(ORDER_NUMBER);
    expect(actions()).toBe(1);
  });

  test("a 200 KB replay of the order action is refused with 413 (NFR-041, ADR-008.5)", async ({ page }) => {
    await seedCart(page, [{ product: cement, quantity: 1 }]);
    await fillRequiredFields(page);
    const sent = page.waitForRequest((request) => request.method() === "POST" && request.headers()["next-action"] !== undefined);
    await submitButton(page).click();
    const actionId = (await sent).headers()["next-action"]!;
    await expect(page.getByTestId("order-number")).toHaveText(ORDER_NUMBER);

    // Actions resolve by id, not by path, so the replay goes to "/" (the proxy checks every path).
    const replay = await page.request.post("/", {
      headers: { "next-action": actionId, "content-type": "text/plain;charset=UTF-8" },
      data: "x".repeat(200 * 1024),
    });
    expect(replay.status()).toBe(413);

    // Through an /admin path, which the proxy leaves to the admin: Next re-posts the foreign action to
    // the shop as a stream without a length, the proxy answers 411, and Next drops that answer, so
    // the action never runs and no action result (an RSC stream) comes back (review MAJOR 1).
    const viaAdmin = await page.request.post("/admin/x", {
      headers: { "next-action": actionId, "content-type": "text/plain;charset=UTF-8" },
      data: "x".repeat(200 * 1024),
    });
    expect(viaAdmin.headers()["content-type"] ?? "").not.toContain("text/x-component");
  });

  test("products the server refuses are marked even when the cart check fails (FR-126, D7)", async ({ page }) => {
    await page.route("**/zahtev/provera?**", (route) => route.fulfill({ status: 500, body: "{}" }));
    await seedCart(page, [
      { product: cement, quantity: 10 },
      { product: flagged, quantity: 1 },
    ]);
    await expect(page.getByText("Cene trenutno nije moguće proveriti", { exact: false })).toBeVisible();
    await expect(submitButton(page)).toBeEnabled();
    await fillRequiredFields(page);
    await submitButton(page).click();
    await expect(page.getByRole("alert").filter({ hasText: "Neki proizvodi više nisu dostupni." })).toBeVisible();
    await expect(page.getByRole("main").locator(`[data-product-id="${flagged.id}"]`)).toContainText("Proizvod više nije dostupan");
    await expect(total(page)).toHaveText("8.500 RSD");
    await expect(submitButton(page)).toBeDisabled();
    await removeButton(page.getByRole("main"), flagged.id).click();
    await expect(submitButton(page)).toBeEnabled();
  });

  test("marked lines disable the button until they are removed (FR-130)", async ({ page }) => {
    await seedCart(page, [
      { product: cement, quantity: 10 },
      { product: flagged, quantity: 1 },
    ]);
    await expect(page.getByTestId("blocked-note")).toHaveText("Uklonite označene proizvode da biste poslali zahtev.");
    await expect(submitButton(page)).toBeDisabled();
    await removeButton(page, flagged.id).click();
    await expect(page.getByTestId("blocked-note")).toHaveCount(0);
    await expect(submitButton(page)).toBeEnabled();
  });

  test("an empty request offers the categories", async ({ page }) => {
    await gotoHydrated(page, "/zahtev");
    await expect(page.getByText("Vaš zahtev je prazan")).toBeVisible();
    await expect(page.getByRole("main").getByRole("link", { name: "Izolacija", exact: true })).toHaveAttribute(
      "href",
      "/kategorije/izolacija",
    );
    await expect(requestForm(page)).toHaveCount(0);
  });
});

test.describe("cart check route (FR-036, ADR-004)", () => {
  test("returns current data for known ids only, never cached", async ({ request }) => {
    const response = await request.get(`/zahtev/provera?ids=${cement.id},${flagged.id},${UNKNOWN_ID}`);
    expect(response.status()).toBe(200);
    expect(response.headers()["cache-control"]).toBe("no-store");
    const body = (await response.json()) as { id: string; outOfStock: boolean; price: number }[];
    expect(body.map((p) => p.id).sort()).toEqual([cement.id, flagged.id].sort());
    expect(body.find((p) => p.id === flagged.id)!.outOfStock).toBe(true);
    expect(body.find((p) => p.id === cement.id)).toMatchObject({ price: 850, sku: cement.sku });
  });

  test("rejects malformed ids with 400", async ({ request }) => {
    for (const ids of ["1%27%20OR%201%3D1", "a", Array.from({ length: 101 }, (_, i) => i + 1).join(",")]) {
      const response = await request.get(`/zahtev/provera?ids=${ids}`);
      expect(response.status(), ids).toBe(400);
      expect(response.headers()["cache-control"]).toBe("no-store");
    }
  });
});

test.describe("NFR-023 flow 1 to the submit", () => {
  test("browse → filter → add → /zahtev → submit", async ({ page }) => {
    await gotoHydrated(page, `/kategorije/${FIXTURE_CATEGORIES.thirtyProducts}`);
    await page.getByRole("checkbox", { name: "Sakrij nedostupne" }).check();
    await expect(page).toHaveURL(/dostupno=1/, NAV);
    const first = page.getByTestId("product-list").getByRole("article").first();
    const name = (await first.getByRole("heading", { level: 2 }).textContent())!.trim();
    await first.getByRole("textbox").fill("3");
    await first.getByRole("button", { name: /Dodaj u zahtev/ }).click();
    await expect(page.getByTestId("cart-count")).toHaveText(/1$/);
    await cartButton(page).click();
    await drawer(page).getByRole("link", { name: "Pregledaj i pošalji zahtev" }).click();
    await expect(page).toHaveURL(/\/zahtev$/, NAV);
    await expect(cartLine(page.getByRole("main"), name)).toBeVisible();
    await fillRequiredFields(page);
    await submitButton(page).click();
    await expect(page.getByTestId("order-number")).toHaveText(ORDER_NUMBER);
    await expect(page.getByTestId("order-confirmation")).toContainText(name);
  });
});

test.describe("at 390 px (NFR-015, NFR-016, NFR-019)", () => {
  test.use({ viewport: PHONE_VIEWPORT });

  test("drawer and form controls are at least 44 × 44 px", async ({ page }) => {
    await seedCart(page, [{ product: cement, quantity: 10 }]);
    const line = cartLine(page.getByRole("main"), cement.name);
    await expectTapTarget(line.getByRole("button", { name: "Smanji količinu" }), "minus");
    await expectTapTarget(line.getByRole("button", { name: "Povećaj količinu" }), "plus");
    await expectTapTarget(line.getByRole("textbox"), "quantity");
    await expectTapTarget(line.getByRole("button", { name: /^Ukloni/ }), "remove");
    const form = requestForm(page);
    for (const label of ["Ime i prezime", "Telefon", "Adresa dostave", "Email"]) {
      await expectTapTarget(form.getByLabel(label), label);
    }
    await expectTapTarget(form.locator("label").filter({ hasText: "Preuzimanje u radnji" }), "pickup choice");
    await expectTapTarget(form.locator("label").filter({ hasText: "Poručujem kao firmu" }), "company choice");
    await expectTapTarget(submitButton(page), "submit");

    await cartButton(page).click();
    await expectTapTarget(drawer(page).getByRole("button", { name: "Nazad na formular" }), "back to form");
    await expectTapTarget(drawer(page).getByRole("button", { name: "Nastavi kupovinu" }), "continue");
    await expectTapTarget(drawer(page).getByRole("button", { name: "Isprazni zahtev" }), "clear");
    await expectTapTarget(drawer(page).getByRole("button", { name: "Zatvori" }), "close");
  });

  test("the open drawer has no axe violations", async ({ page }) => {
    test.slow();
    await seedCart(page, [{ product: cement, quantity: 10 }, { product: flagged, quantity: 1 }, { product: tiles, quantity: 2.5 }], "/");
    await cartButton(page).click();
    await expect(drawer(page).getByTestId("cart-line")).toHaveCount(3);
    const scan = await new AxeBuilder({ page }).include('[data-testid="cart-drawer"]').withTags(WCAG_TAGS).analyze();
    expect(scan.violations).toEqual([]);
  });

  test("/zahtev with field errors has no horizontal scroll and no axe violations", async ({ page, browserName }) => {
    test.slow();
    await seedCart(page, [{ product: cement, quantity: 10 }, { product: tiles, quantity: 2.5 }]);
    await submitButton(page).click();
    await expect(requestForm(page).getByText("Unesite ime i prezime.")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    // Focus on the first error scrolls the page; a row then sitting under the sticky header would
    // count as an obscured target (axe target-size), which is a scroll artefact, not a defect.
    await page.evaluate(() => window.scrollTo(0, 0));
    // Playwright 1.65 crashes the Firefox page when axe scans this form with errors shown (the
    // tooling crash of Phase 2; the same form scans clean in Firefox without errors, and in
    // Chromium and WebKit with them). Firefox scans the lines; the form scan runs in the others.
    const parts = ['section[aria-labelledby="zahtev-proizvodi"]', ...(browserName === "firefox" ? [] : ["form[aria-labelledby]"])];
    for (const part of parts) {
      const scan = await new AxeBuilder({ page }).include(part).withTags(WCAG_TAGS).analyze();
      expect(scan.violations, part).toEqual([]);
    }
  });

  test("/zahtev without errors has no axe violations", async ({ page }) => {
    test.slow();
    await seedCart(page, [{ product: cement, quantity: 10 }]);
    const scan = await new AxeBuilder({ page }).include("main").withTags(WCAG_TAGS).analyze();
    expect(scan.violations).toEqual([]);
  });

  test("the confirmation has no axe violations", async ({ page }) => {
    test.slow();
    await seedCart(page, [{ product: cement, quantity: 10 }]);
    await fillRequiredFields(page);
    await submitButton(page).click();
    await expect(page.getByTestId("order-number")).toHaveText(ORDER_NUMBER);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const scan = await new AxeBuilder({ page }).include("main").withTags(WCAG_TAGS).analyze();
    expect(scan.violations).toEqual([]);
  });
});
