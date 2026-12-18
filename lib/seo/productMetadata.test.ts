import { describe, expect, it } from "vitest";
import { makeProduct } from "@/tests/factories";
import { productDescription, productTitle } from "./productMetadata";

describe("productTitle (FR-140, FR-100)", () => {
  it("uses the full name when the SEO title is empty or blank (the layout adds | PREGMAT)", () => {
    expect(productTitle(makeProduct({ name: "Beli cement 25 kg", seoTitle: null }))).toBe("Beli cement 25 kg");
    expect(productTitle(makeProduct({ name: "Beli cement 25 kg", seoTitle: "   " }))).toBe("Beli cement 25 kg");
  });

  it("uses a filled-in SEO title exactly, without the suffix", () => {
    expect(productTitle(makeProduct({ seoTitle: " Beli cement – akcija " }))).toEqual({ absolute: "Beli cement – akcija" });
  });

  it("keeps titles unique for two products with the same name and different brands", () => {
    const a = productTitle(makeProduct({ name: "Lepak za pločice", brand: "Ceresit" }));
    const b = productTitle(makeProduct({ name: "Lepak za pločice", brand: "Knauf" }));
    expect(a).toBe("Lepak za pločice Ceresit");
    expect(b).toBe("Lepak za pločice Knauf");
  });
});

describe("productDescription (FR-100)", () => {
  it("uses the SEO description when filled in", () => {
    expect(productDescription(makeProduct({ seoDescription: " Opis za Google " }))).toBe("Opis za Google");
  });

  it("builds one from name, šifra and price with the PDV note otherwise", () => {
    const product = makeProduct({ name: "Beli cement 25 kg", sku: "CEM-002", price: 1200, unit: "kom", seoDescription: "" });
    expect(productDescription(product)).toBe(
      "Beli cement 25 kg, šifra CEM-002: 1.200 RSD / kom, cena sa PDV-om. Pošaljite zahtev za porudžbinu ili nas pozovite.",
    );
  });
});
