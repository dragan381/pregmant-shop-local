import { describe, expect, it } from "vitest";
import { brandKey } from "@/lib/catalog/brand";
import { fullName } from "@/lib/catalog/fullName";
import { categoryScope } from "@/lib/catalog/listQuery";
import { isOnPromotion } from "@/lib/catalog/promotion";
import { normalise } from "@/lib/catalog/search";
import { PACKAGE_QTY_UNITS, UNITS } from "@/lib/catalog/types";
import { FIXTURE_CATEGORIES, FIXTURE_PRODUCTS, placeholderCategories, placeholderProducts } from "./index";

const categoryBySlug = (slug: string) => {
  const category = placeholderCategories.find((c) => c.slug === slug);
  if (!category) throw new Error(`missing category ${slug}`);
  return category;
};

const productsIn = (slug: string) => {
  const scope = categoryScope(categoryBySlug(slug).id, placeholderCategories);
  return placeholderProducts.filter((product) => scope.has(product.categoryId));
};

const bySku = (sku: string) => {
  const product = placeholderProducts.find((p) => p.sku === sku);
  if (!product) throw new Error(`missing product ${sku}`);
  return product;
};

describe("placeholder categories (C-10)", () => {
  const topLevel = placeholderCategories.filter((category) => category.parentId === null);

  it("has at least 10 top-level categories and some subcategories", () => {
    expect(topLevel.length).toBeGreaterThanOrEqual(10);
    expect(placeholderCategories.some((category) => category.parentId !== null)).toBe(true);
  });

  it("is never deeper than two levels (FR-137)", () => {
    const ids = new Map(placeholderCategories.map((category) => [category.id, category]));
    for (const category of placeholderCategories) {
      if (category.parentId === null) continue;
      expect(ids.get(category.parentId)?.parentId).toBeNull();
    }
  });

  it("has unique ids and case-insensitively unique slugs (BR-011)", () => {
    expect(new Set(placeholderCategories.map((c) => c.id)).size).toBe(placeholderCategories.length);
    expect(new Set(placeholderCategories.map((c) => c.slug.toLowerCase())).size).toBe(placeholderCategories.length);
  });

  it("has at least 10 products in every top-level category, subcategories included", () => {
    for (const category of topLevel) {
      expect(productsIn(category.slug).length, category.slug).toBeGreaterThanOrEqual(10);
    }
  });

  it("gives every top-level category an image and marks descriptions as placeholders", () => {
    for (const category of topLevel) expect(category.image, category.slug).not.toBeNull();
    for (const category of placeholderCategories) expect(category.description).toContain("[PLACEHOLDER");
  });
});

describe("placeholder products (C-10)", () => {
  it("has at least 100 products with unique numeric ids", () => {
    expect(placeholderProducts.length).toBeGreaterThanOrEqual(100);
    expect(placeholderProducts.every((product) => /^\d+$/.test(product.id))).toBe(true);
    expect(new Set(placeholderProducts.map((p) => p.id)).size).toBe(placeholderProducts.length);
  });

  it("has unique šifre and slugs regardless of letter case (BR-011)", () => {
    expect(new Set(placeholderProducts.map((p) => p.sku.toLowerCase())).size).toBe(placeholderProducts.length);
    expect(new Set(placeholderProducts.map((p) => p.slug.toLowerCase())).size).toBe(placeholderProducts.length);
  });

  it("puts every product in a known category", () => {
    const ids = new Set(placeholderCategories.map((category) => category.id));
    expect(placeholderProducts.every((product) => ids.has(product.categoryId))).toBe(true);
  });

  it("marks every description as a placeholder (BR-014)", () => {
    expect(placeholderProducts.every((product) => product.description.includes("[PLACEHOLDER"))).toBe(true);
  });

  it("has whole, positive prices and only valid units (BR-001)", () => {
    for (const product of placeholderProducts) {
      expect(Number.isInteger(product.price) && product.price >= 1, product.sku).toBe(true);
      expect(UNITS).toContain(product.unit);
      if (product.oldPrice !== null) expect(Number.isInteger(product.oldPrice), product.sku).toBe(true);
      if (product.packageQtyUnit !== null) expect(PACKAGE_QTY_UNITS).toContain(product.packageQtyUnit);
    }
  });

  it("covers every unit, including m² and m", () => {
    const units = new Set(placeholderProducts.map((product) => product.unit));
    for (const unit of UNITS) expect(units, unit).toContain(unit);
  });

  it("contains the edge cases the UI must handle", () => {
    expect(placeholderProducts.filter((p) => p.images.length === 0).length).toBeGreaterThanOrEqual(5);
    expect(placeholderProducts.filter((p) => p.outOfStock).length).toBeGreaterThanOrEqual(5);
    expect(placeholderProducts.filter(isOnPromotion).length).toBeGreaterThanOrEqual(5);
    expect(placeholderProducts.some((p) => p.name.length > 100)).toBe(true);
    expect(placeholderProducts.some((p) => p.packageQty !== null && p.packageQtyUnit !== null)).toBe(true);
    expect(placeholderProducts.some((p) => p.quantityStep !== null && p.quantityStep > 1)).toBe(true);
    expect(placeholderProducts.some((p) => p.images.length > 1)).toBe(true);
  });

  it("gives every image an alt text from the full name (FR-139)", () => {
    for (const product of placeholderProducts) {
      const name = fullName(product.name, product.brand);
      product.images.forEach((image, index) => {
        expect(image.alt).toBe(index === 0 ? name : `${name}, slika ${index + 1}`);
      });
    }
  });
});

describe("placeholder brands (C-10, BR-022, BR-023)", () => {
  const brands = placeholderProducts.flatMap((product) => (product.brand === null ? [] : [product.brand]));

  it("has at least 5 distinct brand texts and products without a brand", () => {
    expect(new Set(brands).size).toBeGreaterThanOrEqual(5);
    expect(placeholderProducts.some((product) => product.brand === null)).toBe(true);
  });

  it("has two spellings that differ only in letter case", () => {
    expect(brands).toContain("Ceresit");
    expect(brands).toContain("ceresit");
  });

  it("has two spellings that differ only in diacritics", () => {
    const pairs = [...new Set(brands)].filter(
      (brand, _, all) => all.some((other) => other !== brand && other.toLowerCase() !== brand.toLowerCase() && normalise(other) === normalise(brand)),
    );
    expect(pairs.length).toBeGreaterThanOrEqual(2);
  });

  it("has a product whose name already contains its brand", () => {
    expect(
      placeholderProducts.some((p) => p.brand !== null && fullName(p.name, p.brand) === p.name),
    ).toBe(true);
  });

  it("has two products with the same name and different brands, with different slugs (FR-140)", () => {
    const sameName = placeholderProducts.filter((p) => p.name === "Fasadna boja bela 15 l");
    expect(sameName).toHaveLength(2);
    expect(new Set(sameName.map((p) => brandKey(p.brand ?? ""))).size).toBe(2);
    expect(sameName[0].slug).not.toBe(sameName[1].slug);
  });

  it("stores brands cleaned under BR-022", () => {
    for (const brand of brands) {
      expect(brand).toBe(brand.trim());
      expect(brand).not.toContain(",");
      expect(brand.length).toBeLessThanOrEqual(40);
    }
  });
});

describe("named fixtures (plan F6)", () => {
  it("contains every fixture product with exactly its values", () => {
    for (const fixture of Object.values(FIXTURE_PRODUCTS)) {
      const product = bySku(fixture.sku);
      expect(product.name).toBe(fixture.name);
      expect(product.unit).toBe(fixture.unit);
      expect(product.price).toBe(fixture.price);
      if ("brand" in fixture) expect(product.brand).toBe(fixture.brand);
      if ("packaging" in fixture) expect(product.packaging).toBe(fixture.packaging);
      if ("packageQty" in fixture) expect(product.packageQty).toBe(fixture.packageQty);
      if ("oldPrice" in fixture) expect(product.oldPrice).toBe(fixture.oldPrice);
    }
  });

  it("keeps fixture ids stable, because stored carts refer to them (FR-035)", () => {
    expect(bySku("CEM-001").id).toBe("101");
    expect(bySku("CEM-002").id).toBe("102");
    expect(bySku("LEP-001").id).toBe("401");
    expect(bySku("PLO-001").id).toBe("501");
    expect(bySku("BAS-001").id).toBe("1501");
  });

  it("has the US-003 and US-004 values", () => {
    expect(bySku("CEM-001")).toMatchObject({ name: "Portland cement 25 kg", price: 850, unit: "kom", packaging: "vreća 25 kg" });
    expect(bySku("CEM-002")).toMatchObject({ name: "Beli cement 25 kg", price: 1200, slug: "beli-cement-25kg" });
    expect(bySku("CEM-002").specs.length).toBeGreaterThan(0);
    expect(bySku("LEP-008")).toMatchObject({ price: 1500, unit: "kom", packageQty: 25, packageQtyUnit: "kg" });
    expect(bySku("SIT-003")).toMatchObject({ unit: "kom", packageQty: null });
    expect(bySku("PLO-002")).toMatchObject({ unit: "m²", packageQty: 6, packageQtyUnit: "m²" });
    expect(bySku("LEP-001")).toMatchObject({ name: "Lepak za pločice CM 11", brand: "Ceresit" });
    expect(bySku("LEP-001").slug).toBe("lepak-za-plocice-cm-11-ceresit");
    expect(bySku("BAS-001").slug).toBe("djubrivo-npk-25-kg");
  });

  it("has a 'Cement i malteri' with 24 products and the subcategory 'Malteri'", () => {
    expect(productsIn(FIXTURE_CATEGORIES.cementAndMortars)).toHaveLength(24);
    expect(categoryBySlug(FIXTURE_CATEGORIES.mortars).parentId).toBe(categoryBySlug(FIXTURE_CATEGORIES.cementAndMortars).id);
    expect(categoryBySlug(FIXTURE_CATEGORIES.cementAndMortars).name).toBe("Cement i malteri");
    expect(categoryBySlug(FIXTURE_CATEGORIES.mortars).name).toBe("Malteri");
  });

  it("has 'Lepkovi' with exactly 3 Ceresit, 1 ceresit, 2 Knauf and 2 without brand", () => {
    const adhesives = productsIn(FIXTURE_CATEGORIES.adhesives);
    const count = (brand: string | null) => adhesives.filter((product) => product.brand === brand).length;
    expect(categoryBySlug(FIXTURE_CATEGORIES.adhesives).name).toBe("Lepkovi");
    expect(adhesives).toHaveLength(8);
    expect([count("Ceresit"), count("ceresit"), count("Knauf"), count(null)]).toEqual([3, 1, 2, 2]);
  });

  it("has a category with exactly 30 products, including a flagged one and one above 1000 RSD (C-10)", () => {
    const thirty = productsIn(FIXTURE_CATEGORIES.thirtyProducts);
    expect(thirty).toHaveLength(30);
    expect(thirty.some((product) => product.outOfStock)).toBe(true);
    expect(thirty.some((product) => product.price > 1000)).toBe(true);
    // So "Sakrij nedostupne" removes something even under "Cena do 1000" (US-002 first scenario).
    expect(thirty.some((product) => product.outOfStock && product.price <= 1000)).toBe(true);
  });

  it("has a category holding exactly Cement, Čelični čekić and Šrafovi", () => {
    const names = productsIn(FIXTURE_CATEGORIES.sortTrio).map((product) => product.name);
    expect(names).toHaveLength(3);
    expect(names.some((name) => name.startsWith("Cement"))).toBe(true);
    expect(names).toContain("Čelični čekić 500 g");
    expect(names).toContain("Šrafovi 5×50 mm");
  });
});
