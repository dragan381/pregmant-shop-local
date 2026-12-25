import { expect, test, type APIResponse, type BrowserContext, type Page, type Response } from "@playwright/test";
import sharp from "sharp";
import { FIXTURE_CATEGORIES } from "../data/placeholder";
import { ADMIN_NAV, loginToAdmin, waitForHydration, watchViolations } from "./adminSupport";
import { cement, DESKTOP_VIEWPORT, gotoHydrated } from "./support";
import { cspEditorFor, testPageFor } from "./users";

/**
 * Security headers and CSP on every page type and in the admin (NFR-038, ADR-008.3; Phase 7.3).
 * Each browser page records `securitypolicyviolation` events from the first script on, so a
 * blocked script, style, image or frame fails the test. Phase 7b added `/health` and `/robots.txt`.
 */

const EXPECTED_HEADERS: Record<string, RegExp> = {
  "content-security-policy": /script-src 'self' 'nonce-[^']+' 'strict-dynamic'/,
  "x-content-type-options": /^nosniff$/,
  "referrer-policy": /^strict-origin-when-cross-origin$/,
  "permissions-policy": /^camera=\(\), microphone=\(\), geolocation=\(\)$/,
  "x-frame-options": /^DENY$/,
};

function expectSecurityHeaders(response: Response | APIResponse | null, label: string) {
  expect(response, `${label} answered`).not.toBeNull();
  const headers = response!.headers();
  for (const [name, pattern] of Object.entries(EXPECTED_HEADERS)) {
    expect(headers[name], `${name} on ${label}`).toMatch(pattern);
  }
  expect(headers["content-security-policy"], `no unsafe-inline script on ${label}`).not.toMatch(/script-src[^;]*'unsafe-inline'/);
}

const PUBLIC_PAGES = [
  { name: "home", path: "/" },
  { name: "category", path: `/kategorije/${FIXTURE_CATEGORIES.thirtyProducts}` },
  { name: "product", path: `/proizvodi/${cement.slug}` },
  { name: "search", path: "/pretraga?q=cement" },
  { name: "request", path: "/zahtev" },
  { name: "contact", path: "/kontakt" },
  { name: "not found", path: "/proizvodi/ne-postoji" },
] as const;

test.describe("public pages (NFR-038)", () => {
  for (const { name, path } of PUBLIC_PAGES) {
    test(`${name}: every header and no CSP violation`, async ({ page }) => {
      const violations = await watchViolations(page);
      const response = await page.goto(path);
      expectSecurityHeaders(response, path);
      await expect(page.getByTestId("cart-count")).toHaveAttribute("data-hydrated", "true");
      expect(await violations()).toEqual([]);
    });
  }

  test("the map on /kontakt loads under frame-src without a violation", async ({ page }) => {
    const violations = await watchViolations(page);
    const response = await page.goto("/kontakt");
    expect(response!.headers()["content-security-policy"]).toContain("frame-src https://www.google.com");
    await page.getByRole("button", { name: "Prikaži mapu" }).click();
    await expect(page.getByTestId("map-frame")).toBeVisible();
    expect(await violations()).toEqual([]);
  });

  test("the request flow sends its Server Action without a violation", async ({ page }) => {
    const violations = await watchViolations(page);
    await gotoHydrated(page, `/proizvodi/${cement.slug}`);
    await page.getByRole("region", { name: "Cena i poručivanje" }).getByRole("button", { name: "Dodaj u zahtev" }).click();
    await gotoHydrated(page, "/zahtev");
    const form = page.getByRole("form", { name: "Vaši podaci" });
    await form.getByLabel("Ime i prezime").fill("Marko Marković");
    await form.getByLabel("Telefon").fill("064 123 4567");
    await form.getByLabel("Adresa dostave").fill("Industrijska zona bb, Beograd");
    await page.getByRole("button", { name: "Pošalji zahtev za porudžbinu" }).click();
    await expect(page.getByTestId("order-confirmation")).toBeVisible();
    expect(await violations()).toEqual([]);
  });

  for (const path of ["/zahtev/provera?ids=1", "/api/products?limit=1", "/health", "/robots.txt"]) {
    test(`${path}: the headers on a data route`, async ({ request }) => {
      expectSecurityHeaders(await request.get(path), path);
    });
  }

  test("/health answers 200 with no data (FR-144)", async ({ request }) => {
    const response = await request.get("/health");
    expect(response.status()).toBe(200);
    expect(response.headers()["cache-control"]).toBe("no-store");
    expect(await response.json()).toEqual({ status: "ok" });
  });

  test("/robots.txt blocks nothing while the protection is off (FR-103; the sitemap line comes in Phase 9)", async ({ request }) => {
    const body = await (await request.get("/robots.txt")).text();
    expect(body).toMatch(/User-Agent: \*/i);
    expect(body).not.toMatch(/Disallow: \/\s*$/m);
    expect((await request.get("/")).headers()["x-robots-tag"]).toBeUndefined();
  });

  test("images use Next's optimizer while the protection is off (Phase 7b decision A)", async ({ request }) => {
    const html = await (await request.get("/")).text();
    const optimized = /<img\b[^>]*\bsrc="(\/_next\/image\?[^"]+)"/.exec(html)?.[1];
    expect(optimized, "an optimized image on the home page").toBeDefined();
    const image = await request.get(optimized!.replaceAll("&amp;", "&"));
    expect(image.status()).toBe(200);
    expect(image.headers()["content-type"]).toMatch(/^image\//);
  });

  test("bad input to the shop's data route gets a plain error, no internals (NFR-046, review MINOR 13)", async ({ request }) => {
    const leaks = [/\bat\s+\S+\s+\(/, /"stack"/, /node_modules/, /[A-Za-z]:\\|\/app\//, /\bSELECT\b|\bWHERE\b/i];
    for (const ids of ["abc", "1,,2", "-1", "9".repeat(400), "1'--", Array.from({ length: 500 }, (_, i) => i + 1).join(",")]) {
      const response = await request.get(`/zahtev/provera?ids=${encodeURIComponent(ids)}`);
      expect(response.status(), ids.slice(0, 20)).toBeLessThan(500);
      const body = await response.text();
      for (const leak of leaks) expect(body, `${ids.slice(0, 20)} ${leak}`).not.toMatch(leak);
    }
  });
});

test.describe("admin pages anonymously (NFR-038, NFR-051)", () => {
  test("the login page: headers and no violation", async ({ page }) => {
    test.setTimeout(180_000);
    const violations = await watchViolations(page);
    const response = await page.goto("/admin/login", ADMIN_NAV);
    expectSecurityHeaders(response, "/admin/login");
    await waitForHydration(page.getByRole("button", { name: "Prijava" }));
    expect(await violations()).toEqual([]);
  });

  test("/admin/create-first-user is unusable once an account exists", async ({ page }) => {
    test.setTimeout(180_000);
    await page.goto("/admin/create-first-user", ADMIN_NAV);
    await expect(page).not.toHaveURL(/create-first-user/, ADMIN_NAV);
    await expect(page.locator("#field-confirm-password")).toHaveCount(0);
  });
});

/**
 * Logged in as this browser's CSP Editor (one login per browser; the global setup empties the login
 * limit's counter). Serial, so the login and the recorded violations are shared.
 */
test.describe("admin pages logged in (NFR-038)", () => {
  test.describe.configure({ mode: "serial", timeout: 240_000 });

  let context: BrowserContext;
  let page: Page;
  let violations: () => Promise<string[]>;
  let token: string;
  const created: { collection: string; id: number }[] = [];

  const api = () => ({ Authorization: `JWT ${token}` });

  test.beforeAll(async ({ browser, browserName }) => {
    test.setTimeout(300_000);
    context = await browser.newContext({ viewport: DESKTOP_VIEWPORT });
    page = await context.newPage();
    violations = await watchViolations(page);
    await loginToAdmin(page, cspEditorFor(browserName).email);
    token = (await context.cookies()).find((cookie) => cookie.name === "payload-token")?.value ?? "";
    expect(token, "admin session").not.toBe("");
  });

  test.afterAll(async () => {
    if (!page) return;
    for (const { collection, id } of created.reverse()) {
      await page.request.delete(`/api/${collection}/${id}`, { headers: api() });
    }
    await context.close();
  });

  test("dashboard and products list", async () => {
    for (const path of ["/admin", "/admin/collections/products"]) {
      const response = await page.goto(path, ADMIN_NAV);
      expectSecurityHeaders(response, path);
      await expect(page.getByRole("banner").getByRole("link", { name: "Odjava" })).toBeVisible(ADMIN_NAV);
    }
    expect(await violations()).toEqual([]);
  });

  test("a product edit with a rich-text (Lexical) change", async ({ browserName }) => {
    const sku = `CSP-${browserName.toUpperCase()}-${Date.now()}`;
    const category = await page.request.post("/api/categories", {
      headers: api(),
      data: { name: `E2E CSP ${sku}`, icon: "tools", isTestData: true },
    });
    expect(category.ok(), await category.text()).toBe(true);
    const categoryId = ((await category.json()) as { doc: { id: number } }).doc.id;
    created.push({ collection: "categories", id: categoryId });
    const product = await page.request.post("/api/products", {
      headers: api(),
      data: { sku, name: `E2E CSP proizvod ${sku}`, category: categoryId, price: 900, unit: "kom", isTestData: true },
    });
    expect(product.ok(), await product.text()).toBe(true);
    const productId = ((await product.json()) as { doc: { id: number } }).doc.id;
    created.push({ collection: "products", id: productId });

    const response = await page.goto(`/admin/collections/products/${productId}`, ADMIN_NAV);
    expectSecurityHeaders(response, "product edit");
    // Lexical owns its editable element (no React props on it), so wait for the form around it.
    await waitForHydration(page.locator("#field-sku"));
    const editor = page.locator(".rich-text-lexical [contenteditable='true']").first();
    await expect(editor).toBeVisible(ADMIN_NAV);
    await editor.click();
    await page.keyboard.type("Opis za proveru CSP-a.");
    const saved = page.waitForResponse(
      (res) => res.url().includes(`/api/products/${productId}`) && res.request().method() !== "GET",
      ADMIN_NAV,
    );
    await page.locator("#action-save").click();
    expect((await saved).ok()).toBe(true);
    expect(await violations()).toEqual([]);
  });

  test("an image upload in the admin", async ({ browserName }) => {
    const response = await page.goto("/admin/collections/media/create", ADMIN_NAV);
    expectSecurityHeaders(response, "media create");
    const photo = await sharp({ create: { width: 640, height: 480, channels: 3, background: "#d08020" } }).jpeg().toBuffer();
    const input = page.locator("input[type='file']").first();
    await waitForHydration(page.locator("#action-save"));
    await input.setInputFiles({ name: `csp-${browserName}.jpg`, mimeType: "image/jpeg", buffer: photo });
    const saved = page.waitForResponse((res) => res.url().includes("/api/media") && res.request().method() === "POST", ADMIN_NAV);
    await page.locator("#action-save").click();
    const result = await saved;
    expect(result.ok(), await result.text()).toBe(true);
    created.push({ collection: "media", id: ((await result.json()) as { doc: { id: number } }).doc.id });
    // The preview of the stored image comes from this site (img-src 'self').
    await expect(page.locator("#field-originalFilename")).toHaveValue(`csp-${browserName}.jpg`, ADMIN_NAV);
    expect(await violations()).toEqual([]);
  });

  test("a page edit", async ({ browserName }) => {
    const testPage = testPageFor(browserName);
    const found = await page.request.get(`/api/pages?where[slug][equals]=${testPage.slug}&depth=0`, { headers: api() });
    const id = ((await found.json()) as { docs: { id: number }[] }).docs[0]?.id;
    expect(id, `test page ${testPage.slug} from the global setup`).toBeDefined();
    const response = await page.goto(`/admin/collections/pages/${id}`, ADMIN_NAV);
    expectSecurityHeaders(response, "page edit");
    await expect(page.locator("#field-slug")).toHaveValue(testPage.slug, ADMIN_NAV);
    await waitForHydration(page.locator("#field-title"));
    expect(await violations()).toEqual([]);
  });

  test("a file just under 10 MB reaches Payload whole through the proxy (FR-079, D7)", async ({ browserName }) => {
    // Without proxyClientMaxBodySize Next buffers 10 MiB for the proxy and cuts the rest off.
    const fileBytes = 10 * 1024 * 1024 - 64;
    const boundary = `----pregmat${Date.now()}`;
    const pdf = padPdf(fileBytes);
    const body = Buffer.concat([
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="veliki-${browserName}.pdf"\r\n` +
          "Content-Type: application/pdf\r\n\r\n",
      ),
      pdf,
      Buffer.from(`\r\n--${boundary}--\r\n`),
    ]);
    expect(body.length, "the request body is over 10 MiB").toBeGreaterThan(10 * 1024 * 1024);

    const response = await page.request.post("/api/media", {
      headers: { ...api(), "content-type": `multipart/form-data; boundary=${boundary}` },
      data: body,
      timeout: 120_000,
    });
    expect(response.status(), await response.text()).toBe(201);
    const { doc } = (await response.json()) as { doc: { id: number; filesize: number } };
    created.push({ collection: "media", id: doc.id });
    expect(doc.filesize).toBe(fileBytes);
  });
});

/** A PDF of exactly `bytes` bytes that passes Payload's structure check (padded with comment lines). */
function padPdf(bytes: number): Buffer {
  const head = Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\n");
  const tail = Buffer.from("xref\n0 3\n0000000000 65535 f \ntrailer<</Size 3/Root 1 0 R>>\nstartxref\n0\n%%EOF\n");
  const padding = Buffer.alloc(bytes - head.length - tail.length, 0x20);
  padding[0] = 0x25; // "%": the padding is one long comment
  padding[padding.length - 1] = 0x0a;
  return Buffer.concat([head, padding, tail]);
}
