import type { Payload, RequiredDataFromCollectionSlug } from "payload";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildSearchText } from "../../lib/catalog/search";
import type { Product } from "../../payload-types";
import { createCategory, createStaff, expectFieldError, getTestPayload, resetDatabase, type SessionUser } from "./helpers";

/**
 * Product hooks of Phase 7.2 (US-013; FR-077, FR-110, FR-139, FR-140, BR-011, BR-022, ADR-005),
 * saved as the Editor with access rules on, the way the admin saves them.
 */

let payload: Payload;
let editor: SessionUser;
let categoryId: number;

type ProductInput = Partial<RequiredDataFromCollectionSlug<"products">>;

function createProduct(data: ProductInput): Promise<Product> {
  return payload.create({
    collection: "products",
    data: { category: categoryId, price: 900, unit: "kom", ...data } as RequiredDataFromCollectionSlug<"products">,
    overrideAccess: false,
    user: editor,
  });
}

function updateProduct(id: number, data: ProductInput): Promise<Product> {
  return payload.update({ collection: "products", id, data, overrideAccess: false, user: editor });
}

async function uploadImage(name: string): Promise<number> {
  const data = await sharp({ create: { width: 40, height: 30, channels: 3, background: "#cccccc" } }).png().toBuffer();
  const media = await payload.create({
    collection: "media",
    data: {},
    file: { data, mimetype: "image/png", name, size: data.length },
    overrideAccess: false,
    user: editor,
  });
  return media.id;
}

afterAll(async () => {
  await payload.destroy();
});

beforeAll(async () => {
  payload = await getTestPayload();
  await resetDatabase(payload);
  ({ editor } = await createStaff(payload));
  categoryId = (await createCategory(payload, "Cement i malteri", "cement-i-malteri")).id;
});

describe("šifra (US-013, FR-077, BR-011)", () => {
  it("rejects a duplicate šifra, naming the existing product, in any letter case", async () => {
    await createProduct({ sku: "CEM-050", name: "Cement 25 kg" });

    for (const sku of ["CEM-050", "cem-050", " Cem-050 "]) {
      await expectFieldError(createProduct({ sku, name: "Drugi cement" }), "sku", /„Cement 25 kg” \(šifra CEM-050\)/);
    }
    const { totalDocs } = await payload.count({ collection: "products", where: { skuKey: { equals: "cem-050" } } });
    expect(totalDocs).toBe(1);
  });

  it("rejects changing a šifra to one another product has, and allows keeping its own", async () => {
    await createProduct({ sku: "CEM-052", name: "Cement 50 kg" });
    const other = await createProduct({ sku: "CEM-051", name: "Cement 40 kg" });
    await expectFieldError(updateProduct(other.id, { sku: "cem-052" }), "sku", /Cement 50 kg/);

    const kept = await updateProduct(other.id, { sku: "CEM-051", price: 950 });
    expect(kept.price).toBe(950);
  });

  it("stores the šifra trimmed with its lower-case key", async () => {
    const product = await createProduct({ sku: "  CEM-060 ", name: "Cement beli" });
    expect(product.sku).toBe("CEM-060");
    expect(product.skuKey).toBe("cem-060");
  });

  it("derives the key from the šifra even when a client sends its own (BR-011)", async () => {
    const product = await createProduct({ sku: "CEM-070", name: "Cement sivi", skuKey: "nesto-drugo" });
    expect(product.skuKey).toBe("cem-070");
    const forged = await updateProduct(product.id, { skuKey: "oslobodjeno" });
    expect(forged.skuKey).toBe("cem-070");
    await expectFieldError(createProduct({ sku: "cem-070", name: "Cement drugi" }), "sku", /Cement sivi/);
  });
});

describe("slug (US-013, FR-110, FR-140)", () => {
  it("builds the address from the name without diacritics, with a number when it is taken", async () => {
    const first = await createProduct({ sku: "ALT-500", name: "Čelični čekić 500 g" });
    const second = await createProduct({ sku: "ALT-501", name: "Čelični čekić 500 g" });
    const third = await createProduct({ sku: "ALT-502", name: "Čelični  čekić 500 g" });
    expect(first.slug).toBe("celicni-cekic-500-g");
    expect(second.slug).toBe("celicni-cekic-500-g-2");
    expect(third.slug).toBe("celicni-cekic-500-g-3");
  });

  it("keeps a long name's slug and alt text within the field limits", async () => {
    const image = await uploadImage("dugi.png");
    const name = `${"Termoizolaciona fasadna ploča ".repeat(6)}`.trim().slice(0, 200);
    const product = await createProduct({ sku: "ALT-530", name, brand: "Knauf Insulation", images: [{ image }, { image }] });
    expect(product.slug?.length).toBeLessThanOrEqual(200);
    expect(product.images?.[0]?.alt?.length).toBeLessThanOrEqual(200);
    expect(product.images?.[1]?.alt).toMatch(/, slika 2$/);
  });

  it("keeps a stored slug exactly as it is on an unrelated save", async () => {
    const product = await createProduct({ sku: "ALT-540", name: "Libela 60 cm" });
    // An older form of address, as an import might have written it.
    await payload.db.updateOne({ collection: "products", id: product.id, data: { slug: "Libela_60cm" }, req: undefined });
    const saved = await updateProduct(product.id, { price: 1200 });
    expect(saved.slug).toBe("Libela_60cm");
  });

  it("builds the slug from the full name, so the same name with another brand stays apart (FR-140)", async () => {
    const ceresit = await createProduct({ sku: "LEP-101", name: "Lepak za pločice", brand: "Ceresit" });
    const knauf = await createProduct({ sku: "LEP-102", name: "Lepak za pločice", brand: "Knauf" });
    expect(ceresit.slug).toBe("lepak-za-plocice-ceresit");
    expect(knauf.slug).toBe("lepak-za-plocice-knauf");
  });

  it("cleans a typed slug and refuses one another product has", async () => {
    const typed = await createProduct({ sku: "ALT-510", name: "Klešta", slug: "Moja Klešta 200" });
    expect(typed.slug).toBe("moja-klesta-200");

    await expectFieldError(
      createProduct({ sku: "ALT-511", name: "Druga klešta", slug: "MOJA-klesta-200" }),
      "slug",
      /„moja-klesta-200” je već zauzeta \(proizvod „Klešta”\)/,
    );
  });

  it("keeps the slug when the name changes and rebuilds an emptied one", async () => {
    const product = await createProduct({ sku: "ALT-520", name: "Odvijač PH2" });
    const renamed = await updateProduct(product.id, { name: "Odvijač PH2 dugi" });
    expect(renamed.slug).toBe("odvijac-ph2");

    const cleared = await updateProduct(product.id, { slug: "" });
    expect(cleared.slug).toBe("odvijac-ph2-dugi");
  });
});

describe("duplicating a product in the admin", () => {
  const duplicate = (id: number) => payload.duplicate({ collection: "products", id, overrideAccess: false, user: editor });

  it("gives the copy its own šifra, a fresh slug and the draft status", async () => {
    const source = await createProduct({ sku: "DUP-001", name: "Pesak 0-4 mm", brand: "Kosmaj" });
    expect(source.status).toBe("objavljen");
    const copy = await duplicate(source.id);
    expect(copy).toMatchObject({
      sku: "DUP-001-KOPIJA",
      skuKey: "dup-001-kopija",
      slug: "pesak-0-4-mm-kosmaj-2",
      name: "Pesak 0-4 mm",
      status: "nacrt",
    });

    const second = await duplicate(source.id);
    expect(second.sku).toBe("DUP-001-KOPIJA-2");
  });

  it("keeps a long šifra within 40 characters", async () => {
    const source = await createProduct({ sku: "D".repeat(40), name: "Šljunak 8-16 mm" });
    const copy = await duplicate(source.id);
    expect(copy.sku).toBe(`${"D".repeat(33)}-KOPIJA`);
  });
});

describe("image alt texts (US-013, FR-139)", () => {
  it("fills empty alt texts from the full name and keeps a filled one", async () => {
    const first = await uploadImage("lepak-1.png");
    const second = await uploadImage("lepak-2.png");
    const product = await createProduct({
      sku: "LEP-011",
      name: "Lepak za pločice CM 11",
      brand: "Ceresit",
      images: [{ image: first }, { image: second }],
    });
    expect(product.images?.map((row) => row.alt)).toEqual([
      "Lepak za pločice CM 11 Ceresit",
      "Lepak za pločice CM 11 Ceresit, slika 2",
    ]);

    const third = await uploadImage("lepak-3.png");
    const updated = await updateProduct(product.id, {
      images: [
        { image: first, alt: "Džak lepka spreda" },
        { image: second, alt: product.images?.[1]?.alt },
        { image: third },
      ],
    });
    expect(updated.images?.map((row) => row.alt)).toEqual([
      "Džak lepka spreda",
      "Lepak za pločice CM 11 Ceresit, slika 2",
      "Lepak za pločice CM 11 Ceresit, slika 3",
    ]);
  });
});

describe("brand (US-013, BR-022)", () => {
  it("saves a product without a brand", async () => {
    const empty = await createProduct({ sku: "BRN-001", name: "Gips 5 kg", brand: "" });
    const blank = await createProduct({ sku: "BRN-002", name: "Gips 10 kg", brand: "   " });
    expect(empty.brand).toBeNull();
    expect(blank.brand).toBeNull();
    expect(empty.slug).toBe("gips-5-kg");
  });

  it("trims the brand and reduces runs of spaces", async () => {
    const product = await createProduct({ sku: "BRN-003", name: "Fasadna boja", brand: "  Šumadija   Kolor " });
    expect(product.brand).toBe("Šumadija Kolor");
  });

  it("rejects a brand with a comma", async () => {
    await expectFieldError(
      createProduct({ sku: "BRN-004", name: "Silikon", brand: "Ceresit, Henkel" }),
      "brand",
      /^Brend ne sme da sadrži zarez\.$/,
    );
  });
});

describe("search text (ADR-005)", () => {
  it("is built from the name, brand and šifra, and follows later changes", async () => {
    const product = await createProduct({ sku: "DJU-001", name: "Đubrivo NPK 25 kg", brand: "Šumadija" });
    expect(product.searchText).toBe(buildSearchText({ name: "Đubrivo NPK 25 kg", brand: "Šumadija", sku: "DJU-001" }));
    expect(product.searchText).toContain("dubrivo");

    const rebranded = await updateProduct(product.id, { brand: "Knauf" });
    expect(rebranded.searchText).toBe(buildSearchText({ name: "Đubrivo NPK 25 kg", brand: "Knauf", sku: "DJU-001" }));
  });

  it("keeps every derived field on a partial update such as the out-of-stock switch", async () => {
    const product = await createProduct({ sku: "PAR-001", name: "Malter 25 kg", brand: "Baumit" });
    const flagged = await updateProduct(product.id, { outOfStock: true });
    expect(flagged).toMatchObject({
      outOfStock: true,
      sku: "PAR-001",
      skuKey: "par-001",
      slug: "malter-25-kg-baumit",
      brand: "Baumit",
      searchText: product.searchText,
    });
  });
});
