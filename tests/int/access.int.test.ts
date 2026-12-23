import { Forbidden, NotFound, type Payload, type RequiredDataFromCollectionSlug } from "payload";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  createCategory,
  createInfoPages,
  createStaff,
  expectFieldError,
  getTestPayload,
  INFO_PAGES,
  resetDatabase,
  richText,
  TEST_PASSWORD,
  type SessionUser,
} from "./helpers";
import { jwt, rest, tokenFor } from "./rest";

/**
 * Access rules of requirements §3.1, ADR-004 (NFR-011) and ADR-005 through the Local API with
 * `overrideAccess: false`, which applies the same rules as the REST endpoints. HTTP-level probes
 * of `/api/*` follow in Phase 7.3 (`errors.test.ts`, headers E2E).
 */

let payload: Payload;
let admin: SessionUser;
let editor: SessionUser;
let categoryId: number;

const asUser = (user: SessionUser | null) => ({ user, overrideAccess: false });

/** Product data without the fields that have defaults (status, outOfStock), to test those defaults. */
const productData = (sku: string, price = 900) =>
  ({ sku, name: `Cement ${sku}`, category: categoryId, price, unit: "kom" }) as RequiredDataFromCollectionSlug<"products">;

afterAll(async () => {
  await payload.destroy();
});

beforeAll(async () => {
  payload = await getTestPayload();
  await resetDatabase(payload);
  ({ admin, editor } = await createStaff(payload));
  await createInfoPages(payload);
  categoryId = (await createCategory(payload, "Cement i malteri", "cement-i-malteri")).id;
  for (const [sku, status] of [
    ["CEM-001", "objavljen"],
    ["CEM-002", "objavljen"],
    ["CEM-099", "nacrt"],
  ] as const) {
    await payload.create({
      collection: "products",
      data: { sku, name: `Proizvod ${sku}`, category: categoryId, price: 850, unit: "kom", status },
      overrideAccess: true,
    });
  }
});

describe("products and the catalogue (US-012, FR-109, NFR-011)", () => {
  it("shows anonymous visitors only published products", async () => {
    const { docs } = await payload.find({ collection: "products", ...asUser(null) });
    expect(docs.map((doc) => doc.sku).sort()).toEqual(["CEM-001", "CEM-002"]);
  });

  it("does not reveal a draft to an anonymous visitor, even when asked for it", async () => {
    const drafts = await payload.find({
      collection: "products",
      where: { status: { equals: "nacrt" } },
      ...asUser(null),
    });
    expect(drafts.totalDocs).toBe(0);
  });

  it("shows staff the drafts too", async () => {
    const { totalDocs } = await payload.find({ collection: "products", ...asUser(editor) });
    expect(totalDocs).toBe(3);
  });

  it("lets the Editor create a product and refuses an anonymous visitor", async () => {
    const created = await payload.create({
      collection: "products",
      data: productData("CEM-050"),
      ...asUser(editor),
    });
    expect(created.status).toBe("objavljen");
    expect(created.outOfStock).toBe(false);

    await expect(
      payload.create({
        collection: "products",
        data: productData("CEM-051"),
        ...asUser(null),
      }),
    ).rejects.toBeInstanceOf(Forbidden);
  });

  it("rejects a price with decimals (BR-001)", async () => {
    await expectFieldError(
      payload.create({
        collection: "products",
        data: productData("CEM-052", 900.5),
        ...asUser(editor),
      }),
      "price",
      /ceo iznos u dinarima/,
    );
  });

  it.each([
    ["zero", 0],
    ["negative", -500],
  ])("rejects a %s price (FR-076: at least 1 RSD)", async (_label, price) => {
    await expectFieldError(
      payload.create({ collection: "products", data: productData("CEM-053", price), ...asUser(editor) }),
      "price",
      /1/,
    );
  });

  it("rejects a product without a price with a field message, not a database error", async () => {
    const withoutPrice: Partial<RequiredDataFromCollectionSlug<"products">> = productData("CEM-054");
    delete withoutPrice.price;
    await expectFieldError(
      payload.create({
        collection: "products",
        data: withoutPrice as RequiredDataFromCollectionSlug<"products">,
        ...asUser(editor),
      }),
      "price",
      /obavezno/,
    );
  });

  it("requires a positive package quantity with its unit (FR-026)", async () => {
    await expectFieldError(
      payload.create({
        collection: "products",
        data: { ...productData("CEM-055"), packageQty: 0, packageQtyUnit: "kg" },
        ...asUser(editor),
      }),
      "packageQty",
      /0[.,]01/,
    );
    await expectFieldError(
      payload.create({ collection: "products", data: { ...productData("CEM-056"), packageQty: 25 }, ...asUser(editor) }),
      "packageQtyUnit",
      /jedinicu/,
    );
  });

  it("lets anonymous visitors read categories but not change them", async () => {
    expect((await payload.find({ collection: "categories", ...asUser(null) })).totalDocs).toBe(1);
    await expect(
      payload.create({ collection: "categories", data: { name: "X", icon: "tools" }, ...asUser(null) }),
    ).rejects.toBeInstanceOf(Forbidden);
  });
});

describe("users (US-012, FR-112, M6)", () => {
  it("returns only the Editor's own account to the Editor", async () => {
    const { docs } = await payload.find({ collection: "users", ...asUser(editor) });
    expect(docs.map((doc) => doc.email)).toEqual([editor.email]);
  });

  it("returns every account to the Administrator", async () => {
    const { totalDocs } = await payload.find({ collection: "users", ...asUser(admin) });
    expect(totalDocs).toBe(2);
  });

  it("ignores an Editor's attempt to make themselves Administrator", async () => {
    const updated = await payload.update({
      collection: "users",
      id: editor.id,
      data: { role: "admin" },
      ...asUser(editor),
    });
    expect(updated.role).toBe("editor");
    const stored = await payload.findByID({ collection: "users", id: editor.id, overrideAccess: true });
    expect(stored.role).toBe("editor");
  });

  it("refuses an Editor reading or changing another account", async () => {
    await expect(payload.findByID({ collection: "users", id: admin.id, ...asUser(editor) })).rejects.toBeInstanceOf(
      NotFound,
    );
    await expect(
      payload.update({ collection: "users", id: admin.id, data: { name: "X" }, ...asUser(editor) }),
    ).rejects.toBeInstanceOf(Forbidden);
    await expect(payload.delete({ collection: "users", id: admin.id, ...asUser(editor) })).rejects.toBeInstanceOf(
      Forbidden,
    );
  });

  it("lets the Editor change their own password (the /admin/account form)", async () => {
    const newPassword = "nova-lozinka-urednika-2"; // gitleaks:allow (test-only account)
    await payload.update({ collection: "users", id: editor.id, data: { password: newPassword }, ...asUser(editor) });
    const login = await payload.login({ collection: "users", data: { email: editor.email, password: newPassword } });
    expect(login.user?.id).toBe(editor.id);
    // Restore, so later tests can log in with the shared test password.
    await payload.update({ collection: "users", id: editor.id, data: { password: TEST_PASSWORD }, overrideAccess: true });
  });

  it("refuses an Editor creating an account and lets the Administrator create an Editor", async () => {
    // No role: an Administrator-created account defaults to Editor.
    const credentials = { email: "novi@test.pregmat.local", password: TEST_PASSWORD };
    const data = credentials as RequiredDataFromCollectionSlug<"users">;
    await expect(payload.create({ collection: "users", data, ...asUser(editor) })).rejects.toBeInstanceOf(Forbidden);

    const created = await payload.create({ collection: "users", data, ...asUser(admin) });
    expect(created.role).toBe("editor");
    const login = await payload.login({ collection: "users", data: credentials });
    expect(login.user?.email).toBe(credentials.email);
    await payload.delete({ collection: "users", id: created.id, overrideAccess: true });
  });

  it("refuses a password under 12 characters (NFR-010)", async () => {
    await expectFieldError(
      payload.create({
        collection: "users",
        data: { email: "kratka@test.pregmat.local", password: "kratka-11ch", role: "editor" },
        ...asUser(admin),
      }),
      "password",
      /najmanje 12 znakova/,
    );
  });

  it("lets only the Administrator lift a lockout (NFR-010)", async () => {
    // Payload's generated type asks for a password, but unlocking reads only the email.
    const byEmail = (email: string) => ({ email }) as { email: string; password: string };
    await expect(
      payload.unlock({ collection: "users", data: byEmail(admin.email), overrideAccess: false, req: { user: editor } }),
    ).rejects.toBeInstanceOf(Forbidden);
    await expect(
      payload.unlock({ collection: "users", data: byEmail(editor.email), overrideAccess: false, req: { user: admin } }),
    ).resolves.toBe(true);
  });

  it("refuses a short password through the forgotten-password reset too (NFR-010)", async () => {
    const token = await payload.forgotPassword({ collection: "users", data: { email: editor.email }, disableEmail: true });
    await expectFieldError(
      payload.resetPassword({ collection: "users", data: { token, password: "kratka-11ch" }, overrideAccess: true }),
      "password",
      /najmanje 12 znakova/,
    );
    const login = await payload.login({ collection: "users", data: { email: editor.email, password: TEST_PASSWORD } });
    expect(login.user?.id).toBe(editor.id);
  });

  it("refuses anonymous visitors any account data", async () => {
    await expect(payload.find({ collection: "users", ...asUser(null) })).rejects.toBeInstanceOf(Forbidden);
  });
});

describe("info pages (US-011, US-016, FR-099, FR-141)", () => {
  const pageBySlug = async (slug: string) => {
    const { docs } = await payload.find({ collection: "pages", where: { slug: { equals: slug } }, overrideAccess: true });
    const page = docs[0];
    if (!page) throw new Error(`page ${slug} missing`);
    return page;
  };

  it("has the six fixed pages, created by the seed path", async () => {
    const { docs } = await payload.find({ collection: "pages", ...asUser(null), limit: 10 });
    expect(docs.map((doc) => doc.slug).sort()).toEqual([...INFO_PAGES].sort());
  });

  it("lets the Editor change the title and body of every page", async () => {
    for (const slug of INFO_PAGES) {
      const page = await pageBySlug(slug);
      const updated = await payload.update({
        collection: "pages",
        id: page.id,
        data: { title: `Novi naslov ${slug}`, body: richText(`Novi tekst ${slug}.`) },
        ...asUser(editor),
      });
      expect(updated.title).toBe(`Novi naslov ${slug}`);
      expect(JSON.stringify(updated.body)).toContain(`Novi tekst ${slug}.`);
    }
  });

  it("keeps the slug when anyone tries to change it", async () => {
    const page = await pageBySlug("privatnost");
    for (const user of [editor, admin]) {
      const updated = await payload.update({
        collection: "pages",
        id: page.id,
        data: { slug: "druga-adresa" },
        ...asUser(user),
      });
      expect(updated.slug).toBe("privatnost");
    }
  });

  it("refuses everyone creating or deleting a page", async () => {
    const page = await pageBySlug("reklamacije");
    for (const user of [editor, admin]) {
      await expect(
        payload.create({ collection: "pages", data: { slug: "nova", title: "Nova", body: richText("x") }, ...asUser(user) }),
      ).rejects.toBeInstanceOf(Forbidden);
      await expect(payload.delete({ collection: "pages", id: page.id, ...asUser(user) })).rejects.toBeInstanceOf(Forbidden);
    }
    expect((await payload.count({ collection: "pages", overrideAccess: true })).totalDocs).toBe(6);
  });

  it("refuses anonymous visitors changing a page", async () => {
    const page = await pageBySlug("kontakt");
    await expect(
      payload.update({ collection: "pages", id: page.id, data: { title: "Hakovano" }, ...asUser(null) }),
    ).rejects.toBeInstanceOf(Forbidden);
  });
});

describe("site content globals (US-016, FR-097, FR-098)", () => {
  it("lets the Editor update the site settings", async () => {
    const updated = await payload.updateGlobal({
      slug: "siteSettings",
      data: {
        phone: "+381 11 123 4567",
        email: "prodaja@example.com",
        companyName: "[PLACEHOLDER] PREGMAT d.o.o.",
        heroTitle: "[PLACEHOLDER] Naslov",
        trustBar: [{ text: "Dostava" }, { text: "Preuzimanje" }, { text: "Telefonom" }, { text: "Izvođači" }],
        paymentText: "Plaćanje pouzećem.",
        deliveryText: "Dostava po dogovoru.",
        submitLabel: "Pošalji zahtev",
        submitNote: "Neobavezujući zahtev.",
        pickupOffered: false,
      },
      ...asUser(editor),
    });
    expect(updated.phone).toBe("+381 11 123 4567");
    expect(updated.trustBar).toHaveLength(4);
    expect(updated.pickupOffered).toBe(false);
  });

  it("rejects a fifth trust-bar item and an item over 40 characters (FR-058)", async () => {
    await expectFieldError(
      payload.updateGlobal({
        slug: "siteSettings",
        data: { trustBar: [1, 2, 3, 4, 5].map((n) => ({ text: `Poruka ${n}` })) },
        ...asUser(editor),
      }),
      "trustBar",
      /4/,
    );
    await expectFieldError(
      payload.updateGlobal({ slug: "siteSettings", data: { trustBar: [{ text: "x".repeat(41) }] }, ...asUser(editor) }),
      "trustBar.0.text",
      /40/,
    );
  });

  it("accepts only a Google Maps embed for the contact map (Phase 6 D3)", async () => {
    await expectFieldError(
      payload.updateGlobal({
        slug: "siteSettings",
        data: { mapEmbedUrl: '<iframe src="https://evil.example/maps/embed?pb=1"></iframe>' },
        ...asUser(editor),
      }),
      "mapEmbedUrl",
      /Ugradi mapu/,
    );
    const updated = await payload.updateGlobal({
      slug: "siteSettings",
      data: { mapEmbedUrl: '<iframe src="https://www.google.com/maps/embed?pb=abc" width="600"></iframe>' },
      ...asUser(editor),
    });
    expect(updated.mapEmbedUrl).toContain("https://www.google.com/maps/embed?pb=abc");
  });

  it("lets anonymous visitors read the site settings but not change them", async () => {
    const settings = await payload.findGlobal({ slug: "siteSettings", ...asUser(null) });
    expect(settings.phone).toBe("+381 11 123 4567");
    await expect(
      payload.updateGlobal({ slug: "siteSettings", data: { phone: "000" }, ...asUser(null) }),
    ).rejects.toBeInstanceOf(Forbidden);
  });

  it("lets the Editor update the promo banner and requires a title while it is active", async () => {
    await expectFieldError(
      payload.updateGlobal({ slug: "promoBanner", data: { active: true, title: "" }, ...asUser(editor) }),
      "title",
      /naslov/,
    );
    await expectFieldError(
      payload.updateGlobal({
        slug: "promoBanner",
        data: { active: true, title: "Akcija", link: "javascript:alert(1)" },
        ...asUser(editor),
      }),
      "link",
      /https:\/\//,
    );

    await expectFieldError(
      payload.updateGlobal({ slug: "promoBanner", data: { active: true, title: "x".repeat(101) }, ...asUser(editor) }),
      "title",
      /100/,
    );

    const banner = await payload.updateGlobal({
      slug: "promoBanner",
      data: { active: true, title: "Zimska akcija", text: "Popust na izolaciju.", link: "/akcije", endDate: "2027-01-31" },
      ...asUser(editor),
    });
    expect(banner.active).toBe(true);
    expect(banner.link).toBe("/akcije");
  });

  it("lets the Editor set the order-notification address and hides it from visitors", async () => {
    const updated = await payload.updateGlobal({
      slug: "notifications",
      data: { orderEmail: "zahtevi@example.com" },
      ...asUser(editor),
    });
    expect(updated.orderEmail).toBe("zahtevi@example.com");
    await expect(payload.findGlobal({ slug: "notifications", ...asUser(null) })).rejects.toBeInstanceOf(Forbidden);
  });
});

describe("anonymous write matrix (NFR-011, review MINOR 8)", () => {
  const collections = ["products", "categories", "media", "pages", "users"] as const;

  it.each(collections)("refuses an anonymous create, update and delete on %s", async (collection) => {
    const existing = (await payload.find({ collection, limit: 1, overrideAccess: true })).docs[0];
    await expect(
      payload.create({ collection, data: {} as never, ...asUser(null) }),
      `${collection} create`,
    ).rejects.toBeInstanceOf(Forbidden);
    if (existing) {
      await expect(
        payload.update({ collection, id: existing.id, data: {} as never, ...asUser(null) }),
        `${collection} update`,
      ).rejects.toBeInstanceOf(Forbidden);
      await expect(payload.delete({ collection, id: existing.id, ...asUser(null) }), `${collection} delete`).rejects.toBeInstanceOf(
        Forbidden,
      );
    }
  });

  it.each(["siteSettings", "promoBanner", "notifications"] as const)(
    "refuses an anonymous update of the %s global",
    async (slug) => {
      await expect(payload.updateGlobal({ slug, data: {}, ...asUser(null) })).rejects.toBeInstanceOf(Forbidden);
    },
  );
});

describe("REST API surface (NFR-049, NFR-051; Phase 7.3)", () => {
  it("refuses an anonymous upload through POST /api/media", async () => {
    const form = new FormData();
    form.append("file", new Blob([Buffer.from("x")], { type: "image/png" }), "slika.png");
    const response = await rest("POST", "/api/media", { body: form });
    expect(response.status).toBe(403);
  });

  it("refuses anonymous visitors the user list and account creation", async () => {
    expect((await rest("GET", "/api/users")).status).toBe(403);
    const created = await rest("POST", "/api/users", { json: { email: "napadac@test.pregmat.local", password: "lozinka-duga-123" } }); // gitleaks:allow (test-only value)
    expect(created.status).toBe(403);
    expect((await payload.count({ collection: "users", where: { email: { equals: "napadac@test.pregmat.local" } }, overrideAccess: true })).totalDocs).toBe(0);
  });

  it("makes /api/users/first-register unusable once an account exists", async () => {
    const response = await rest("POST", "/api/users/first-register", {
      json: { email: "drugi-admin@test.pregmat.local", password: "lozinka-duga-123", "confirm-password": "lozinka-duga-123" }, // gitleaks:allow (test-only value)
    });
    expect(response.status).toBe(403);
    expect((await payload.count({ collection: "users", where: { email: { equals: "drugi-admin@test.pregmat.local" } }, overrideAccess: true })).totalDocs).toBe(0);
  });

  it.each(["login_attempts", "system_flags"])("closes /api/%s to visitors and staff", async (slug) => {
    const token = await tokenFor(payload, admin.email, TEST_PASSWORD);
    expect((await rest("GET", `/api/${slug}`)).status).toBe(403);
    expect((await rest("GET", `/api/${slug}`, { headers: jwt(token) })).status).toBe(403);
    expect((await rest("POST", `/api/${slug}`, { headers: jwt(token), json: { key: "x", ipHash: "x" } })).status).toBe(403);
  });

  it("answers /api/access and /api/users/me anonymously without data (accepted, Phase 7.3 D10)", async () => {
    const me = await rest("GET", "/api/users/me");
    expect(await me.json()).toMatchObject({ user: null });
    const access = await rest("GET", "/api/access");
    const text = await access.text();
    expect(text).not.toContain("@test.pregmat.local");
    expect(text).not.toContain("CEM-0");
  });
});
