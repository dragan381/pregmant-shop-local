import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, test, type BrowserContext, type Locator, type Page } from "@playwright/test";
import sharp from "sharp";
import { DESKTOP_VIEWPORT, PHONE_VIEWPORT } from "./support";
import { E2E_PASSWORD, E2E_USERS, editorFor, testPageFor } from "./users";

/**
 * The Payload admin as the Editor sees it (US-012, US-013, US-016; FR-073, FR-074, FR-079, FR-080,
 * FR-141). Needs the database and the accounts and pages of `e2e/global-setup.ts`.
 *
 * One login per browser, shared by every test of this file (serial, one worker per browser), with
 * one Editor account per browser (`editorFor`): concurrent logins to one account race on Payload's
 * session list and log each other out, and the Phase 7.3 login limit (20 per 10 minutes per IP)
 * must not be reached by a test run. Only the last test logs in again. The admin's first compile
 * under `npm run dev` is slow, hence the long timeouts.
 */

test.describe.configure({ mode: "serial", timeout: 120_000 });

const ADMIN_NAV = { timeout: 60_000 };

/** The menu entries FR-074 allows the Editor (orders join in Phase 10). */
const EDITOR_MENU = [
  "/admin/collections/products",
  "/admin/collections/categories",
  "/admin/collections/media",
  "/admin/collections/pages",
  "/admin/globals/promoBanner",
  "/admin/globals/siteSettings",
  "/admin/globals/notifications",
];

let context: BrowserContext;
let page: Page;
let editorEmail: string;

test.beforeAll(async ({ browser, browserName }) => {
  // The first admin request compiles the admin under `npm run dev`, which can take minutes.
  test.setTimeout(300_000);
  editorEmail = editorFor(browserName).email;
  context = await browser.newContext({ viewport: DESKTOP_VIEWPORT });
  page = await context.newPage();
  await loginAsEditor(page, editorEmail);
});

test.afterAll(async () => {
  await context?.close();
});

/**
 * Retried as a whole: under the dev server with three browsers, WebKit occasionally fails the login
 * post itself ("Load failed"). An attempt that did log in is detected and not repeated.
 */
async function loginAsEditor(target: Page, email: string): Promise<void> {
  await expect(async () => {
    await target.goto("/admin/login", ADMIN_NAV);
    if (/\/admin\/?$/.test(new URL(target.url()).pathname)) return; // already logged in
    const submit = target.getByRole("button", { name: "Prijava" });
    await waitForHydration(submit);
    await target.locator("#field-email").fill(email);
    await target.locator("#field-password").fill(E2E_PASSWORD);
    await submit.click();
    await target.waitForURL(/\/admin\/?$/, { timeout: 30_000 });
  }).toPass({ timeout: 100_000 });
  await expect(headerLogout(target)).toBeVisible(ADMIN_NAV);
}

/**
 * REST calls for test data use the shared session's token as a header: Payload's CSRF rule does
 * not accept the session cookie from every browser's request context (Firefox got 403).
 */
async function apiHeaders(): Promise<Record<string, string>> {
  const token = (await context.cookies()).find((cookie) => cookie.name === "payload-token")?.value;
  if (token === undefined) throw new Error("No admin session cookie: the shared login failed.");
  return { Authorization: `JWT ${token}` };
}

/** The "Odjava" button in the page header, found by its accessible name. */
const headerLogout = (target: Page): Locator => target.getByRole("banner").getByRole("link", { name: "Odjava" });

test.describe("Editor login and menu (US-012)", () => {
  test("shows a Serbian admin with only the Editor's sections", async () => {
    await page.goto("/admin", ADMIN_NAV);
    await expect(page.locator("html")).toHaveAttribute("lang", "rs-latin");

    const menu = page.getByRole("complementary").getByRole("navigation");
    await expect(menu.getByRole("link", { name: "Proizvodi" })).toBeVisible(ADMIN_NAV);
    const hrefs = await menu.getByRole("link").evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""));
    expect(hrefs.filter((href) => href !== "/admin/logout").sort()).toEqual([...EDITOR_MENU].sort());

    for (const group of ["Katalog", "Sadržaj sajta", "Podešavanja sajta"]) {
      await expect(menu.getByRole("button", { name: group })).toBeVisible();
    }
    await expect(menu.getByRole("button", { name: "Administracija" })).toHaveCount(0);
  });

  test("denies the users collection by URL", async () => {
    const response = await page.goto("/admin/collections/users", ADMIN_NAV);
    expect(response?.status()).toBe(404);
    await expect(page.getByText(E2E_USERS.admin.email)).toHaveCount(0);
  });

  test("hides the technical API view (FR-080)", async () => {
    await page.goto("/admin/globals/siteSettings", ADMIN_NAV);
    await expect(page.locator("#field-phone")).toBeVisible(ADMIN_NAV);
    await expect(page.getByRole("link", { name: "API", exact: true })).toHaveCount(0);
    // Payload renders no API view for the route (status 200, empty document area).
    await page.goto("/admin/globals/siteSettings/api", ADMIN_NAV);
    await expect(headerLogout(page)).toBeVisible(ADMIN_NAV);
    await expect(page.locator("a[href*='/api/globals/siteSettings']")).toHaveCount(0);
  });
});

test.describe("info pages (US-016, FR-099, FR-141)", () => {
  test("offers no create action on the pages list", async () => {
    await page.goto("/admin/collections/pages", ADMIN_NAV);
    await expect(page.getByRole("heading", { name: "Stranice" })).toBeVisible(ADMIN_NAV);
    await expect(page.getByRole("link", { name: /Kreiraj novo/ })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Kreiraj novo/ })).toHaveCount(0);
  });

  test("lets the Editor change the title, with a read-only slug and no delete action", async ({ browserName }) => {
    const testPage = testPageFor(browserName);
    const found = await page.request.get(`/api/pages?where[slug][equals]=${testPage.slug}&depth=0`, {
      headers: await apiHeaders(),
    });
    const id = ((await found.json()) as { docs: { id: number }[] }).docs[0]?.id;
    expect(id, `test page ${testPage.slug} from the global setup`).toBeDefined();
    await page.goto(`/admin/collections/pages/${id}`, ADMIN_NAV);

    const slug = page.locator("#field-slug");
    await expect(slug).toHaveValue(testPage.slug, ADMIN_NAV);
    await expect(slug).toBeDisabled();
    await expect(page.locator("#action-delete")).toHaveCount(0);

    const title = page.locator("#field-title");
    await waitForHydration(title);
    const newTitle = `${testPage.title} izmenjena`;
    await title.fill(newTitle);
    const saved = page.waitForResponse(
      (response) => response.url().includes("/api/pages/") && response.request().method() !== "GET",
      ADMIN_NAV,
    );
    await page.locator("#action-save").click();
    expect((await saved).ok()).toBe(true);
    await page.reload();
    await expect(page.locator("#field-title")).toHaveValue(newTitle, ADMIN_NAV);
  });
});

test.describe("Editor adds a product with a 6 MB photo (US-013, FR-079)", () => {
  let categoryId: number | undefined;
  let sku: string | undefined;

  test.beforeAll(async ({ browserName }) => {
    sku = `E2E-${browserName.toUpperCase()}-${Date.now()}`;
    // REST calls reuse the token of the shared admin session (no extra login).
    const response = await page.request.post("/api/categories", {
      headers: await apiHeaders(),
      data: { name: `E2E kategorija ${sku}`, icon: "tools", isTestData: true },
    });
    expect(response.ok(), `${response.status()} ${await response.text()}`).toBe(true);
    categoryId = ((await response.json()) as { doc: { id: number } }).doc.id;
  });

  test.afterAll(async () => {
    if (page === undefined || sku === undefined) return;
    const headers = await apiHeaders();
    // Also after a failure: the product by šifra, then the upload by its file name (named after the
    // šifra, so a photo that never reached a saved product is found too), then the category.
    const products = await page.request.get(`/api/products?where[sku][equals]=${sku}&depth=0&limit=10`, { headers });
    const { docs } = (await products.json()) as { docs: { id: number }[] };
    for (const product of docs) await page.request.delete(`/api/products/${product.id}`, { headers });
    const media = await page.request.get(`/api/media?where[filename][like]=${sku.toLowerCase()}&depth=0&limit=10`, {
      headers,
    });
    const { docs: files } = (await media.json()) as { docs: { id: number }[] };
    for (const file of files) await page.request.delete(`/api/media/${file.id}`, { headers });
    if (categoryId !== undefined) await page.request.delete(`/api/categories/${categoryId}`, { headers });
  });

  test("saves the product and lists it in the admin", async () => {
    test.setTimeout(420_000);
    const code = sku ?? "";
    // Unique per browser and run: the three browsers run at the same time.
    const productName = `E2E cement 25 kg ${code}`;
    const photo = await sixMegabytePhoto(`${code}.jpg`);

    await page.goto("/admin/collections/products/create", ADMIN_NAV);
    // Typing or clicking before the form hydrates loses or replays the input (Firefox and WebKit
    // under the dev server), so wait until React has attached its handlers.
    await waitForHydration(page.locator("#field-sku"));
    await waitForHydration(page.locator("#field-images .array-field__add-row"));

    await page.locator("#field-sku").fill(code);
    await page.locator("#field-name").fill(productName);
    await page.locator("#field-price").fill("900");
    await page.locator("#field-packaging").fill("vreća 25 kg");

    await page.locator("#field-category .rs__control").click();
    await page.locator(".rs__option", { hasText: `E2E kategorija ${code}` }).click();

    const images = page.locator("#field-images");
    const rows = images.locator("[id*='-row-']");
    // Payload builds the new row on the server (form state), slow under the dev server, and a
    // click during a dev-server refresh is lost. So click again only while there is no row at all
    // (a second click on a pending row would add a second row), dispatched to the element because
    // a positional click can land while the form still shifts.
    await expect(async () => {
      if ((await rows.count()) === 0) await images.locator(".array-field__add-row").dispatchEvent("click");
      await expect(rows).not.toHaveCount(0, { timeout: 45_000 });
    }).toPass({ timeout: 180_000 });
    // The row header comes first; its upload field follows when the server's form state returns.
    const createNew = images.getByRole("button", { name: "Kreiraj novo" });
    await expect(createNew).toHaveCount(1, { timeout: 150_000 });
    await createNew.click();
    const drawer = page.locator("dialog[open], .drawer--is-open").last();
    await drawer.locator("input[type='file']").setInputFiles(photo);
    const saveMedia = drawer.getByRole("button", { name: "Sačuvaj" });
    await waitForHydration(saveMedia);
    await saveMedia.click();
    // The 6 MB upload and its three WebP sizes take a while under the dev server.
    await expect(drawer).toBeHidden({ timeout: 120_000 });
    await expect(images.getByText(/\.jpg/)).toBeVisible(ADMIN_NAV);

    for (const [field, value] of [
      ["#field-sku", code],
      ["#field-name", productName],
      ["#field-price", "900"],
    ] as const) {
      await expect(page.locator(field)).toHaveValue(value);
    }
    await page.locator("#action-save").click();
    await expect(page.locator("#field-slug")).toHaveValue(`e2e-cement-25-kg-${code.toLowerCase()}`, ADMIN_NAV);

    await page.goto("/admin/collections/products", ADMIN_NAV);
    await expect(page.getByRole("link", { name: productName })).toBeVisible(ADMIN_NAV);
    await expect(page.getByText(code, { exact: true })).toBeVisible();
  });
});

test.describe("Odjava (FR-073)", () => {
  test("replaces the unlabelled icon in the side menu", async () => {
    await page.goto("/admin", ADMIN_NAV);
    await expect(page.getByRole("complementary").getByRole("link", { name: "Odjava" })).toBeVisible(ADMIN_NAV);
    await expect(page.locator("a.nav__log-out")).toHaveCount(0);
  });

  // The last two tests: the first ends the shared session, the second logs in once more.
  for (const [name, viewport] of [
    ["desktop", DESKTOP_VIEWPORT],
    ["phone", PHONE_VIEWPORT],
  ] as const) {
    test(`is a visible text button that logs out (${name})`, async ({ browserName }) => {
      await page.setViewportSize(viewport);
      await loginAsEditor(page, editorEmail);

      const logout = headerLogout(page);
      await expect(logout).toBeInViewport();
      // Polled: WebKit can measure the header while Payload re-renders it after hydration.
      await expect.poll(() => logout.evaluate((element) => element.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);

      // Keyboard-reachable with a visible focus outline. Not in WebKit: Safari tabs to links only
      // with "Press Tab to highlight each item" on, which Playwright cannot set (Phase 6 log).
      if (browserName !== "webkit") {
        await page.locator("body").focus();
        for (let presses = 0; presses < 40 && !(await logout.evaluate((el) => el === document.activeElement)); presses++) {
          await page.keyboard.press("Tab");
        }
        await expect(logout).toBeFocused();
        const outline = await logout.evaluate((element) => getComputedStyle(element).outlineStyle);
        expect(outline).not.toBe("none");
      }

      // Payload's logout view posts the logout and shows the login form; wait for the post itself.
      const loggedOut = page.waitForResponse((response) => response.url().includes("/api/users/logout"), ADMIN_NAV);
      await logout.click();
      expect((await loggedOut).ok()).toBe(true);
      await expect(page.locator("#field-email")).toBeVisible(ADMIN_NAV);
      await page.goto("/admin", ADMIN_NAV);
      await expect(page).toHaveURL(/\/admin\/login/);
    });
  }
});

/**
 * Resolves once React (19.3) has hydrated the element: React attaches a `__reactProps$…` object to
 * each DOM node it owns. An internal detail, so recheck it when React is upgraded.
 */
async function waitForHydration(locator: Locator): Promise<void> {
  await expect
    .poll(() => locator.evaluate((element) => Object.keys(element).some((key) => key.startsWith("__reactProps"))), ADMIN_NAV)
    .toBe(true);
}

/** A JPEG of 6–9 MB (random pixels do not compress), written to a temp folder as `fileName`. */
async function sixMegabytePhoto(fileName: string): Promise<string> {
  const width = 2600;
  const height = 2000;
  const pixels = Buffer.alloc(width * height * 3);
  for (let i = 0; i < pixels.length; i++) pixels[i] = Math.floor(Math.random() * 256);
  let quality = 92;
  let jpeg = await sharp(pixels, { raw: { width, height, channels: 3 } }).jpeg({ quality }).toBuffer();
  while (jpeg.length < 6 * 1024 * 1024 && quality < 100) {
    quality += 2;
    jpeg = await sharp(pixels, { raw: { width, height, channels: 3 } }).jpeg({ quality }).toBuffer();
  }
  if (jpeg.length < 6 * 1024 * 1024 || jpeg.length > 9 * 1024 * 1024) {
    throw new Error(`test photo is ${jpeg.length} bytes, expected 6–9 MB`);
  }
  const file = path.join(await mkdtemp(path.join(tmpdir(), "pregmat-e2e-")), fileName);
  await writeFile(file, jpeg);
  return file;
}
