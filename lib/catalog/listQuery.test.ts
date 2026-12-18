import { describe, expect, it } from "vitest";
import { FIXTURE_CATEGORIES, placeholderCategories, placeholderProducts } from "@/data/placeholder";
import { makeCategory, makeProduct } from "@/tests/factories";
import { DEFAULT_LIST_PARAMS } from "./listParams";
import { applyListQuery, brandOptions, categoryScope, compareNames } from "./listQuery";
import type { ListQuery } from "./types";

function categoryId(slug: string): string {
  const category = placeholderCategories.find((c) => c.slug === slug);
  if (!category) throw new Error(`missing category ${slug}`);
  return category.id;
}

function listCategory(slug: string, change: Partial<ListQuery> = {}) {
  return applyListQuery(placeholderProducts, placeholderCategories, {
    ...DEFAULT_LIST_PARAMS,
    categoryId: categoryId(slug),
    ...change,
  });
}

describe("US-002 page size (FR-002)", () => {
  it("shows 24 products on page 1 and 6 on page 2 of a 30-product category", () => {
    const page1 = listCategory(FIXTURE_CATEGORIES.thirtyProducts);
    const page2 = listCategory(FIXTURE_CATEGORIES.thirtyProducts, { page: 2 });
    expect(page1.total).toBe(30);
    expect(page1.pageCount).toBe(2);
    expect(page1.items).toHaveLength(24);
    expect(page2.items).toHaveLength(6);
    const ids = new Set([...page1.items, ...page2.items].map((product) => product.id));
    expect(ids.size).toBe(30);
  });

  it("shows the last page for a page number beyond it", () => {
    const result = listCategory(FIXTURE_CATEGORIES.thirtyProducts, { page: 99 });
    expect(result.page).toBe(2);
    expect(result.items).toHaveLength(6);
  });

  it("reports one page for an empty result", () => {
    const result = listCategory(FIXTURE_CATEGORIES.thirtyProducts, { priceFrom: 9_000_000 });
    expect(result.total).toBe(0);
    expect(result.pageCount).toBe(1);
    expect(result.page).toBe(1);
  });
});

describe("US-002 sort (FR-007, FR-122)", () => {
  it("orders by name A–Ž with č after c and š after s by default", () => {
    const names = listCategory(FIXTURE_CATEGORIES.sortTrio).items.map((product) => product.name);
    expect(names).toHaveLength(3);
    expect(names[0]).toMatch(/^Cement/);
    expect(names[1]).toMatch(/^Čelični čekić/);
    expect(names[2]).toMatch(/^Šrafovi/);
  });

  it("orders by price ascending and descending", () => {
    const ascending = listCategory(FIXTURE_CATEGORIES.cementAndMortars, { sort: "cena-rastuce" }).items;
    const prices = ascending.map((product) => product.price);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));

    const descending = listCategory(FIXTURE_CATEGORIES.cementAndMortars, { sort: "cena-opadajuce" }).items;
    expect(descending.map((product) => product.price)).toEqual([...prices].sort((a, b) => b - a));
  });

  it("orders by name Ž–A", () => {
    const names = listCategory(FIXTURE_CATEGORIES.sortTrio, { sort: "naziv-za" }).items.map((p) => p.name);
    expect(names[0]).toMatch(/^Šrafovi/);
    expect(names[2]).toMatch(/^Cement/);
  });

  it("treats lj and nj as single letters after l and n (spike S6)", () => {
    expect(compareNames("lupa", "ljuska")).toBeLessThan(0);
    expect(compareNames("nož", "njiva")).toBeLessThan(0);
    expect(compareNames("dom", "džak")).toBeLessThan(0);
    expect(compareNames("džak", "đak")).toBeLessThan(0);
    expect(compareNames("zid", "žica")).toBeLessThan(0);
  });

  it("breaks price ties by name, then by šifra, so pages are stable", () => {
    const products = [
      makeProduct({ name: "B", price: 5, sku: "X-2" }),
      makeProduct({ name: "A", price: 5, sku: "X-3" }),
      makeProduct({ name: "A", price: 5, sku: "X-1" }),
    ];
    const result = applyListQuery(products, [], { ...DEFAULT_LIST_PARAMS, categoryId: null, sort: "cena-rastuce" });
    expect(result.items.map((p) => p.sku)).toEqual(["X-1", "X-3", "X-2"]);
  });
});

describe("US-002 filters (FR-005, FR-006)", () => {
  it("includes subcategory products in a parent category (FR-138)", () => {
    const parent = listCategory(FIXTURE_CATEGORIES.cementAndMortars);
    const child = listCategory(FIXTURE_CATEGORIES.mortars);
    expect(parent.total).toBe(24);
    expect(child.total).toBe(8);
    const childIds = new Set(child.items.map((product) => product.id));
    const parentAll = listCategory(FIXTURE_CATEGORIES.cementAndMortars).items;
    expect(parentAll.filter((product) => childIds.has(product.id))).toHaveLength(8);
  });

  it("hides flagged products with 'Sakrij nedostupne'", () => {
    const all = listCategory(FIXTURE_CATEGORIES.cementAndMortars);
    const available = listCategory(FIXTURE_CATEGORIES.cementAndMortars, { onlyAvailable: true });
    expect(available.total).toBeLessThan(all.total);
    expect(available.items.every((product) => !product.outOfStock)).toBe(true);
  });

  it("limits the price range inclusively", () => {
    const result = listCategory(FIXTURE_CATEGORIES.cementAndMortars, { priceFrom: 540, priceTo: 1000 });
    expect(result.total).toBeGreaterThan(0);
    expect(result.items.every((product) => product.price >= 540 && product.price <= 1000)).toBe(true);
    expect(result.items.some((product) => product.price === 540)).toBe(true);
  });

  it("combines availability and 'Cena do 1000' (US-002 first scenario)", () => {
    const result = listCategory(FIXTURE_CATEGORIES.cementAndMortars, { onlyAvailable: true, priceTo: 1000 });
    expect(result.total).toBeGreaterThan(0);
    expect(result.items.every((product) => !product.outOfStock && product.price <= 1000)).toBe(true);
  });

  it("lists every category when no category is given", () => {
    const result = applyListQuery(placeholderProducts, placeholderCategories, { ...DEFAULT_LIST_PARAMS, categoryId: null });
    expect(result.total).toBe(placeholderProducts.length);
  });
});

describe("US-002 brand filter (FR-008)", () => {
  it("offers 'Ceresit' and 'Knauf' in that order", () => {
    const options = listCategory(FIXTURE_CATEGORIES.adhesives).brandOptions;
    expect(options.map((option) => option.label)).toEqual(["Ceresit", "Knauf"]);
    expect(options.map((option) => option.key)).toEqual(["ceresit", "knauf"]);
    expect(options.map((option) => option.count)).toEqual([4, 2]);
  });

  it("shows 4 products for Ceresit and 6 for both, none without a brand", () => {
    const ceresit = listCategory(FIXTURE_CATEGORIES.adhesives, { brands: ["ceresit"] });
    expect(ceresit.total).toBe(4);
    const both = listCategory(FIXTURE_CATEGORIES.adhesives, { brands: ["ceresit", "knauf"] });
    expect(both.total).toBe(6);
    expect(both.items.every((product) => product.brand !== null)).toBe(true);
    // The options stay complete while a brand is ticked.
    expect(ceresit.brandOptions.map((option) => option.label)).toEqual(["Ceresit", "Knauf"]);
  });

  it("keeps a ticked brand that no longer occurs, with count 0", () => {
    const result = listCategory(FIXTURE_CATEGORIES.adhesives, { brands: ["knauf"], priceTo: 1000 });
    expect(result.total).toBe(0);
    expect(result.brandOptions).toContainEqual({ key: "knauf", label: "Knauf", count: 0 });
  });

  it("ignores a ticked key that matches no product, so URL text never becomes a label", () => {
    const result = listCategory(FIXTURE_CATEGORIES.adhesives, { brands: ["pozovite 06x za popust"] });
    expect(result.brandOptions.map((option) => option.key)).toEqual(["ceresit", "knauf"]);
    expect(result.total).toBe(8);
    const mixed = listCategory(FIXTURE_CATEGORIES.adhesives, { brands: ["knauf", "nepoznat"] });
    expect(mixed.total).toBe(2);
  });

  it("labels a ticked brand that no longer occurs with its most frequent spelling", () => {
    const products = [
      makeProduct({ brand: "ceresit", price: 10 }),
      makeProduct({ brand: "Ceresit", price: 10 }),
      makeProduct({ brand: "Ceresit", price: 10 }),
    ];
    const result = applyListQuery(products, [], { ...DEFAULT_LIST_PARAMS, categoryId: null, brands: ["ceresit"], priceFrom: 50 });
    expect(result.brandOptions).toEqual([{ key: "ceresit", label: "Ceresit", count: 0 }]);
  });

  it("prefers the capitalised spelling on an exact tie", () => {
    const products = [makeProduct({ brand: "ceresit" }), makeProduct({ brand: "Ceresit" })];
    expect(brandOptions(products, [], products)[0].label).toBe("Ceresit");
  });

  it("offers no brand filter when no product has a brand", () => {
    expect(brandOptions([makeProduct(), makeProduct()], [], [])).toEqual([]);
  });

  it("joins spellings that differ only in diacritics and breaks a tie by name order", () => {
    const products = [makeProduct({ brand: "Šumadija Kolor" }), makeProduct({ brand: "Sumadija Kolor" })];
    expect(brandOptions(products, [], products)).toEqual([{ key: "sumadija kolor", label: "Sumadija Kolor", count: 2 }]);
  });
});

describe("categoryScope", () => {
  it("contains the category and its direct subcategories only", () => {
    const categories = [
      makeCategory({ id: "1" }),
      makeCategory({ id: "2", parentId: "1" }),
      makeCategory({ id: "3", parentId: "1" }),
      makeCategory({ id: "4" }),
    ];
    expect([...categoryScope("1", categories)].sort()).toEqual(["1", "2", "3"]);
    expect([...categoryScope("2", categories)]).toEqual(["2"]);
  });
});

describe("search inside a category", () => {
  it("applies the query within the category scope", () => {
    const result = listCategory(FIXTURE_CATEGORIES.adhesives, { q: "lepak plocice" });
    expect(result.total).toBeGreaterThan(0);
    expect(result.items.every((product) => /pločice/i.test(product.name))).toBe(true);
  });

  it("returns nothing for a too-short query even inside a category", () => {
    const result = listCategory(FIXTURE_CATEGORIES.adhesives, { q: "l" });
    expect(result.queryTooShort).toBe(true);
    expect(result.total).toBe(0);
  });
});

describe("promotions list (FR-114)", () => {
  it("lists only products on promotion, combined with the other filters", () => {
    const promoted = makeProduct({ name: "Akcijski", price: 900, oldPrice: 1100 });
    const flaggedPromoted = makeProduct({ name: "Akcijski nedostupan", price: 500, oldPrice: 600, outOfStock: true });
    const regular = makeProduct({ name: "Redovan", price: 800 });
    const equalOld = makeProduct({ name: "Ista cena", price: 800, oldPrice: 800 });
    const all = [promoted, flaggedPromoted, regular, equalOld];
    const base: ListQuery = { ...DEFAULT_LIST_PARAMS, categoryId: null, onSaleOnly: true };

    expect(applyListQuery(all, [], base).items.map((p) => p.name)).toEqual(["Akcijski", "Akcijski nedostupan"]);
    expect(applyListQuery(all, [], { ...base, onlyAvailable: true }).items.map((p) => p.name)).toEqual(["Akcijski"]);
    expect(applyListQuery(all, [], { ...base, onSaleOnly: false }).total).toBe(4);
  });

  it("finds at least 10 placeholder promotions, so the home page can show 8 of them (US-010)", () => {
    const result = applyListQuery(placeholderProducts, placeholderCategories, {
      ...DEFAULT_LIST_PARAMS,
      categoryId: null,
      onSaleOnly: true,
    });
    expect(result.total).toBeGreaterThanOrEqual(10);
  });
});
