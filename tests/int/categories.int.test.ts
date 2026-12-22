import { APIError, type Payload, type RequiredDataFromCollectionSlug } from "payload";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Category } from "../../payload-types";
import { createStaff, expectFieldError, getTestPayload, resetDatabase, type SessionUser } from "./helpers";

/** Category hooks of Phase 7.2 (US-013; FR-110, FR-111, FR-137), saved and deleted as the Editor. */

let payload: Payload;
let editor: SessionUser;
let cement: Category;
let malteri: Category;

type CategoryInput = Partial<RequiredDataFromCollectionSlug<"categories">>;

function createCategory(data: CategoryInput): Promise<Category> {
  return payload.create({
    collection: "categories",
    data: { icon: "cement", ...data } as RequiredDataFromCollectionSlug<"categories">,
    overrideAccess: false,
    user: editor,
  });
}

function updateCategory(id: number, data: CategoryInput): Promise<Category> {
  return payload.update({ collection: "categories", id, data, overrideAccess: false, user: editor });
}

function deleteCategory(id: number): Promise<Category> {
  return payload.delete({ collection: "categories", id, overrideAccess: false, user: editor });
}

async function addProducts(categoryId: number, prefix: string, count: number): Promise<void> {
  for (let n = 1; n <= count; n++) {
    await payload.create({
      collection: "products",
      data: {
        sku: `${prefix}-${String(n).padStart(3, "0")}`,
        name: `${prefix} proizvod ${n}`,
        category: categoryId,
        price: 500,
        unit: "kom",
      } as RequiredDataFromCollectionSlug<"products">,
      overrideAccess: true,
    });
  }
}

async function exists(id: number): Promise<boolean> {
  const { totalDocs } = await payload.count({ collection: "categories", where: { id: { equals: id } } });
  return totalDocs === 1;
}

afterAll(async () => {
  await payload.destroy();
});

beforeAll(async () => {
  payload = await getTestPayload();
  await resetDatabase(payload);
  ({ editor } = await createStaff(payload));
  cement = await createCategory({ name: "Cement i malteri" });
  malteri = await createCategory({ name: "Malteri", parent: cement.id });
  await addProducts(cement.id, "CEM", 16);
  await addProducts(malteri.id, "MAL", 8);
});

describe("slug (FR-110)", () => {
  it("builds the address from the name, with a number when it is taken", async () => {
    expect(cement.slug).toBe("cement-i-malteri");
    const boje = await createCategory({ name: "Boje i lakovi" });
    const boje2 = await createCategory({ name: "Boje i lakovi", parent: boje.id });
    expect(boje.slug).toBe("boje-i-lakovi");
    expect(boje2.slug).toBe("boje-i-lakovi-2");
  });

  it("refuses a typed slug another category has", async () => {
    await expectFieldError(
      createCategory({ name: "Malteri i lepkovi", slug: "Malteri" }),
      "slug",
      /„malteri” je već zauzeta \(kategorija „Malteri”\)/,
    );
  });
});

describe("two levels at most (US-013, FR-137)", () => {
  it("accepts a subcategory of a top-level category", async () => {
    expect((await payload.findByID({ collection: "categories", id: malteri.id, depth: 0 })).parent).toBe(cement.id);
  });

  it("refuses a third level", async () => {
    await expectFieldError(
      createCategory({ name: "Fasadni malteri", parent: malteri.id }),
      "parent",
      /^„Malteri” je već podkategorija\. Izaberite glavnu kategoriju; dozvoljena su najviše dva nivoa\.$/,
    );
  });

  it("refuses a parent for a category that has subcategories", async () => {
    const alat = await createCategory({ name: "Alat" });
    await expectFieldError(updateCategory(cement.id, { parent: alat.id }), "parent", /ima podkategorije/);
    expect((await payload.findByID({ collection: "categories", id: cement.id, depth: 0 })).parent ?? null).toBeNull();
  });

  it("refuses a category as its own parent", async () => {
    const izolacija = await createCategory({ name: "Izolacija" });
    await expectFieldError(updateCategory(izolacija.id, { parent: izolacija.id }), "parent", /sama sebi nadređena/);
  });
});

describe("deleting a category (US-013, FR-111)", () => {
  it("refuses while products and a subcategory remain, counting the subcategory's products", async () => {
    const attempt = deleteCategory(cement.id);
    await expect(attempt).rejects.toBeInstanceOf(APIError);
    await expect(attempt).rejects.toThrow(
      "Kategorija „Cement i malteri” ne može da se obriše jer sadrži 24 proizvoda i 1 podkategoriju. " +
        "Prvo premestite ili obrišite proizvode i podkategorije.",
    );
    expect(await exists(cement.id)).toBe(true);
  });

  it("refuses a subcategory that still has products", async () => {
    await expect(deleteCategory(malteri.id)).rejects.toThrow(/„Malteri” ne može da se obriše jer sadrži 8 proizvoda\./);
    expect(await exists(malteri.id)).toBe(true);
  });

  it("refuses a category whose only content is a subcategory", async () => {
    const plocice = await createCategory({ name: "Pločice" });
    await createCategory({ name: "Zidne pločice", parent: plocice.id });
    await expect(deleteCategory(plocice.id)).rejects.toThrow(/jer ima 1 podkategoriju\./);
  });

  it("deletes an empty category", async () => {
    const prazna = await createCategory({ name: "Prazna kategorija" });
    await deleteCategory(prazna.id);
    expect(await exists(prazna.id)).toBe(false);
  });
});
