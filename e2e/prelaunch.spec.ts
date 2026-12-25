import { expect, test, type APIResponse } from "@playwright/test";
import { FIXTURE_CATEGORIES } from "../data/placeholder";
import { PRELAUNCH_E2E_PASSWORD, PRELAUNCH_E2E_USER } from "../playwright.prelaunch.config";

/**
 * US-019 "Pre-launch environment stays closed" (FR-105, FR-142 to FR-144; Phase 7b), run by
 * `npm run test:e2e:prelaunch` against a production build started as a preview with
 * PRELAUNCH_PROTECTION=off (see playwright.prelaunch.config.ts).
 */

const basic = (user: string, password: string) =>
  `Basic ${Buffer.from(`${user}:${password}`, "utf8").toString("base64")}`;
const AUTHORIZED = { authorization: basic(PRELAUNCH_E2E_USER, PRELAUNCH_E2E_PASSWORD) };
const NOTICE = "Sajt je u pripremi.";

async function expectClosed(response: APIResponse, label: string) {
  expect(response.status(), label).toBe(401);
  expect(response.headers()["www-authenticate"], label).toMatch(/^Basic /);
  expect(response.headers()["x-robots-tag"], label).toBe("noindex, nofollow");
  expect(await response.text(), label).toBe(NOTICE);
}

function robotsMetas(html: string): string[] {
  return [...html.matchAll(/<meta\b[^>]*\bname="robots"[^>]*>/g)].map((match) => match[0]);
}

test.describe("anonymous visitor", () => {
  test("the home page answers 401 with a Basic challenge and the robots header, even with the switch off", async ({ request }) => {
    await expectClosed(await request.get("/"), "/");
  });

  test("files, the admin, the API and the sitemap are closed too", async ({ request }) => {
    const html = await (await request.get("/", { headers: AUTHORIZED })).text();
    const chunk = /\/_next\/static\/[^"']+\.js/.exec(html)?.[0];
    expect(chunk, "a built chunk in the page").toBeDefined();
    const paths = [chunk!, "/images/category-cement.jpg", "/api/media/file/test.webp", "/admin", "/api/products", "/sitemap.xml", "/zahtev/provera?ids=1"];
    for (const path of paths) await expectClosed(await request.get(path), path);
  });

  test("an order attempt gets 401 (Server Action and POST /api/orders)", async ({ request }) => {
    const action = await request.post("/zahtev", {
      headers: { "next-action": "0123456789abcdef0123456789abcdef01234567", "content-type": "text/plain;charset=UTF-8" },
      data: JSON.stringify([{ website: "" }]),
    });
    await expectClosed(action, "Server Action");
    await expectClosed(await request.post("/api/orders", { data: { lines: [] } }), "POST /api/orders");
    // "creates no order" is asserted in Phase 10a, when the orders collection exists.
  });

  test("/robots.txt disallows everything and needs no credentials (FR-143)", async ({ request }) => {
    const response = await request.get("/robots.txt");
    expect(response.status()).toBe(200);
    expect(response.headers()["x-robots-tag"]).toBe("noindex, nofollow");
    const body = await response.text();
    expect(body).toMatch(/User-Agent: \*/i);
    expect(body).toMatch(/^Disallow: \/\s*$/m);
  });

  test("/health answers 200 without credentials and holds no data (FR-144)", async ({ request }) => {
    const response = await request.get("/health");
    expect(response.status()).toBe(200);
    expect(response.headers()["x-robots-tag"]).toBe("noindex, nofollow");
    expect(await response.json()).toEqual({ status: "ok" });
  });
});

test.describe("wrong credentials", () => {
  test("the home page answers 401 and holds no shop content", async ({ request }) => {
    const response = await request.get("/", { headers: { authorization: basic(PRELAUNCH_E2E_USER, "wrong-password-0000") } });
    await expectClosed(response, "wrong password");
    const wrongUser = await request.get("/", { headers: { authorization: basic("admin", PRELAUNCH_E2E_PASSWORD) } });
    await expectClosed(wrongUser, "wrong user");
  });
});

test.describe("with credentials", () => {
  test("a filtered category page loads with the robots header and exactly one noindex, nofollow meta", async ({ request }) => {
    const response = await request.get(`/kategorije/${FIXTURE_CATEGORIES.thirtyProducts}?sort=cena-rastuce`, { headers: AUTHORIZED });
    expect(response.status()).toBe(200);
    expect(response.headers()["x-robots-tag"]).toBe("noindex, nofollow");
    const metas = robotsMetas(await response.text());
    expect(metas).toHaveLength(1);
    expect(metas[0]).toContain('content="noindex, nofollow"');
  });

  for (const path of ["/", "/zahtev", "/pretraga?q=cement", "/kontakt"]) {
    test(`${path} has exactly one noindex, nofollow robots meta (FR-142)`, async ({ request }) => {
      const response = await request.get(path, { headers: AUTHORIZED });
      expect(response.status()).toBe(200);
      const metas = robotsMetas(await response.text());
      expect(metas, path).toHaveLength(1);
      expect(metas[0], path).toContain('content="noindex, nofollow"');
    });
  }

  // Next.js adds its own `<meta name="robots" content="noindex">` to every notFound() response
  // (make-get-server-inserted-html.js, not configurable), so a 404 carries ours plus that one.
  // Both forbid indexing, as do the 404 status and the header (plan §10, Phase 7b deviation).
  test("a 404 page carries noindex, nofollow and only Next's own extra noindex", async ({ request }) => {
    const response = await request.get("/proizvodi/ne-postoji", { headers: AUTHORIZED });
    expect(response.status()).toBe(404);
    expect(response.headers()["x-robots-tag"]).toBe("noindex, nofollow");
    const metas = robotsMetas(await response.text());
    expect(metas.filter((meta) => meta.includes('content="noindex, nofollow"'))).toHaveLength(1);
    expect(metas.filter((meta) => !meta.includes('content="noindex, nofollow"'))).toEqual(['<meta name="robots" content="noindex"/>']);
  });

  // Phase 7b decision A: Next's optimizer cannot pass the credentials on, so images point at the
  // files themselves, which the browser loads with the credentials it holds.
  test("images skip the optimizer and load with the credentials", async ({ request }) => {
    const html = await (await request.get("/", { headers: AUTHORIZED })).text();
    expect(html).not.toContain("/_next/image");
    const source = /<img\b[^>]*\bsrc="(\/images\/[^"]+)"/.exec(html)?.[1];
    expect(source, "a category image on the home page").toBeDefined();
    const image = await request.get(source!, { headers: AUTHORIZED });
    expect(image.status()).toBe(200);
    expect(image.headers()["content-type"]).toMatch(/^image\//);
    await expectClosed(await request.get(source!), `${source} without credentials`);
  });

  test("the first-user screen stays unreachable (404)", async ({ request }) => {
    const response = await request.get("/admin/create-first-user", { headers: AUTHORIZED });
    expect(response.status()).toBe(404);
    expect(response.headers()["x-robots-tag"]).toBe("noindex, nofollow");
  });

  test("the admin login page loads behind the credentials", async ({ request }) => {
    const response = await request.get("/admin/login", { headers: AUTHORIZED });
    expect(response.status()).toBe(200);
    expect(response.headers()["x-robots-tag"]).toBe("noindex, nofollow");
  });
});
