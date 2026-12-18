import { describe, expect, it } from "vitest";
import { makeProduct } from "@/tests/factories";
import { breadcrumbJsonLd, productJsonLd, serializeJsonLd } from "./jsonLd";

const SITE = "https://pregmat.example";

describe("productJsonLd (FR-101, US-017)", () => {
  const cement = makeProduct({
    sku: "CEM-001",
    name: "Portland cement 25 kg",
    price: 850,
    description: "Opis.",
    images: [{ url: "/images/category-cement.jpg", alt: "", width: 512, height: 512 }],
  });

  it("has an Offer with price 850, currency RSD and InStock for a product that is not flagged", () => {
    const data = productJsonLd(SITE, cement, "/proizvodi/portland-cement-25-kg");
    expect(data["@type"]).toBe("Product");
    expect(data.sku).toBe("CEM-001");
    expect(data.url).toBe("https://pregmat.example/proizvodi/portland-cement-25-kg");
    expect(data.image).toEqual(["https://pregmat.example/images/category-cement.jpg"]);
    expect(data.offers).toEqual({
      "@type": "Offer",
      url: "https://pregmat.example/proizvodi/portland-cement-25-kg",
      price: 850,
      priceCurrency: "RSD",
      availability: "https://schema.org/InStock",
    });
  });

  it("reports OutOfStock for a product flagged \"Nema na stanju\"", () => {
    const data = productJsonLd(SITE, { ...cement, outOfStock: true }, "/proizvodi/x");
    expect((data.offers as Record<string, unknown>).availability).toBe("https://schema.org/OutOfStock");
  });

  it("adds the brand only when it is filled in, and names the product by its full name (BR-023)", () => {
    const withBrand = productJsonLd(SITE, { ...cement, name: "Lepak CM 11", brand: "Ceresit" }, "/proizvodi/x");
    expect(withBrand.brand).toEqual({ "@type": "Brand", name: "Ceresit" });
    expect(withBrand.name).toBe("Lepak CM 11 Ceresit");
    expect(productJsonLd(SITE, cement, "/proizvodi/x")).not.toHaveProperty("brand");
  });

  it("leaves out image and description when there are none, and prefers the SEO description", () => {
    const bare = productJsonLd(SITE, { ...cement, images: [], description: "  " }, "/proizvodi/x");
    expect(bare).not.toHaveProperty("image");
    expect(bare).not.toHaveProperty("description");
    expect(productJsonLd(SITE, { ...cement, seoDescription: "SEO opis" }, "/p").description).toBe("SEO opis");
    // Payload keeps "" after a field is cleared: fall back to the description.
    expect(productJsonLd(SITE, { ...cement, seoDescription: "  " }, "/p").description).toBe("Opis.");
  });
});

describe("breadcrumbJsonLd (FR-101)", () => {
  it("starts at Početna and numbers absolute items from 1", () => {
    const data = breadcrumbJsonLd(SITE, [
      { name: "Cement i malteri", path: "/kategorije/cement-i-malteri" },
      { name: "Beli cement 25 kg", path: "/proizvodi/beli-cement-25kg" },
    ]);
    expect(data["@type"]).toBe("BreadcrumbList");
    expect(data.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Početna", item: "https://pregmat.example/" },
      { "@type": "ListItem", position: 2, name: "Cement i malteri", item: "https://pregmat.example/kategorije/cement-i-malteri" },
      { "@type": "ListItem", position: 3, name: "Beli cement 25 kg", item: "https://pregmat.example/proizvodi/beli-cement-25kg" },
    ]);
  });
});

describe("serializeJsonLd (NFR-037)", () => {
  const hostile = makeProduct({ name: "</script><script>alert(1)</script>", description: "a\u2028b\u2029c <b>" });

  it("escapes every < as \\u003c, so a product name cannot close the script tag", () => {
    const text = serializeJsonLd(productJsonLd(SITE, hostile, "/proizvodi/x"));
    expect(text).not.toContain("<");
    expect(text).not.toMatch(/<\/script/i);
    expect(text).toContain("\\u003c/script>\\u003cscript>alert(1)\\u003c/script>");
    expect(text).not.toContain("\u2028");
    expect(text).not.toContain("\u2029");
  });

  it("parses back to the same object", () => {
    const data = productJsonLd(SITE, hostile, "/proizvodi/x");
    expect(JSON.parse(serializeJsonLd(data))).toEqual(data);
  });
});
