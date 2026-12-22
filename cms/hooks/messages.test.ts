import { describe, expect, it } from "vitest";
import {
  categoryDeleteBlockedMessage,
  duplicateSkuMessage,
  parentIsSubcategoryMessage,
  slugTakenMessage,
} from "./messages";

describe("catalogue hook messages", () => {
  it("names the product that already has the šifra (FR-077)", () => {
    expect(duplicateSkuMessage("cem-050", { name: "Cement 25 kg", sku: "CEM-050" })).toBe(
      "Šifra cem-050 već postoji kod proizvoda „Cement 25 kg” (šifra CEM-050). Upišite drugu šifru.",
    );
  });

  it("names the owner of a taken slug", () => {
    expect(slugTakenMessage("cekic", "Čekić", "product")).toContain("(proizvod „Čekić”)");
    expect(slugTakenMessage("alat", "Alat", "category")).toContain("(kategorija „Alat”)");
  });

  it("names the subcategory that cannot become a parent (FR-137)", () => {
    expect(parentIsSubcategoryMessage("Malteri")).toMatch(/^„Malteri” je već podkategorija/);
  });

  describe("category delete (FR-111)", () => {
    it("names both counts when products and subcategories block", () => {
      expect(categoryDeleteBlockedMessage("Cement i malteri", 24, 1)).toBe(
        "Kategorija „Cement i malteri” ne može da se obriše jer sadrži 24 proizvoda i 1 podkategoriju. " +
          "Prvo premestite ili obrišite proizvode i podkategorije.",
      );
    });

    it("uses the Serbian plural forms", () => {
      expect(categoryDeleteBlockedMessage("A", 1, 0)).toContain("sadrži 1 proizvod.");
      expect(categoryDeleteBlockedMessage("A", 0, 2)).toContain("ima 2 podkategorije.");
      expect(categoryDeleteBlockedMessage("A", 0, 5)).toContain("ima 5 podkategorija.");
      expect(categoryDeleteBlockedMessage("A", 0, 21)).toContain("ima 21 podkategoriju.");
    });
  });
});
