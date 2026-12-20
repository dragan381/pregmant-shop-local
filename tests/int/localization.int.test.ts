import type { Payload } from "payload";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createCategory, getTestPayload, resetDatabase } from "./helpers";

/** NFR-021: customer texts are stored per locale, with sr-Latn as the only active one. */

let payload: Payload;

afterAll(async () => {
  await payload.destroy();
});

beforeAll(async () => {
  payload = await getTestPayload();
  await resetDatabase(payload);
});

describe("localized storage (NFR-021)", () => {
  it("stores a product name under sr-Latn with Serbian letters intact", async () => {
    const category = await createCategory(payload, "Keramika i lepkovi", "keramika-i-lepkovi");
    const name = "Keramičke pločice 30×60 ćošak đ š ž";
    const created = await payload.create({
      collection: "products",
      data: { sku: "PLO-001", name, packaging: "pak = 1,44 m²", category: category.id, price: 1251, unit: "m²", status: "objavljen" },
      overrideAccess: true,
    });

    const all = await payload.findByID({ collection: "products", id: created.id, locale: "all", overrideAccess: true });
    // With locale "all" every localized field is an object keyed by locale code.
    expect(all.name).toEqual({ "sr-Latn": name });
    expect(all.packaging).toEqual({ "sr-Latn": "pak = 1,44 m²" });
    expect(all.sku).toBe("PLO-001");
    expect(all.unit).toBe("m²");
  });

  it("stores a category name and a site setting per locale", async () => {
    const category = await createCategory(payload, "Izolacija", "izolacija");
    const all = await payload.findByID({ collection: "categories", id: category.id, locale: "all", overrideAccess: true });
    expect(all.name).toEqual({ "sr-Latn": "Izolacija" });

    await payload.updateGlobal({
      slug: "siteSettings",
      data: { phone: "+381 11 000 0000", email: "info@example.com", companyName: "[PLACEHOLDER] Firma", heroTitle: "Građevinski materijal" },
      overrideAccess: true,
    });
    const settings = await payload.findGlobal({ slug: "siteSettings", locale: "all", overrideAccess: true });
    expect(settings.heroTitle).toEqual({ "sr-Latn": "Građevinski materijal" });
    expect(settings.phone).toBe("+381 11 000 0000");
  });
});
