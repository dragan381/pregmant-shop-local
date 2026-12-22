import { describe, expect, it } from "vitest";
import { fullName } from "./fullName";
import { slugify, uniqueSlug } from "./slug";

describe("slugify (FR-110, US-013)", () => {
  it("writes Serbian Latin without diacritics", () => {
    expect(slugify("Čelični čekić 500 g")).toBe("celicni-cekic-500-g");
  });

  it("writes đ as dj", () => {
    expect(slugify("Đubrivo NPK 25 kg")).toBe("djubrivo-npk-25-kg");
  });

  it("turns × and punctuation into separators", () => {
    expect(slugify("Keramičke pločice 30×60")).toBe("keramicke-plocice-30x60");
    expect(slugify("  Kuglasti ventil 1/2\" (mesing) ")).toBe("kuglasti-ventil-1-2-mesing");
    expect(slugify("Kabl PP-Y 3×1,5 mm²")).toBe("kabl-pp-y-3x1-5-mm");
  });

  it("builds a product slug from the full name (FR-140)", () => {
    expect(slugify(fullName("Lepak za pločice CM 11", "Ceresit"))).toBe("lepak-za-plocice-cm-11-ceresit");
  });
});

describe("uniqueSlug (FR-110)", () => {
  it("adds a number while the slug is taken", () => {
    const taken = new Set(["cement", "cement-2"]);
    expect(uniqueSlug("Cement", (slug) => taken.has(slug))).toBe("cement-3");
    expect(uniqueSlug("Pesak", (slug) => taken.has(slug))).toBe("pesak");
  });

  it("falls back to a fixed word when nothing usable remains", () => {
    expect(uniqueSlug("!!!", () => false)).toBe("proizvod");
  });

  it("uses the given fallback word", () => {
    expect(uniqueSlug("!!!", () => false, { fallback: "kategorija" })).toBe("kategorija");
  });

  it("cuts a long slug at a hyphen so the field limit holds with a number added", () => {
    const name = `${"betonski blok ".repeat(16)}Ceresit`;
    const slug = uniqueSlug(name, (candidate) => !candidate.match(/-\d+$/), { maxLength: 200 });
    expect(slug.length).toBeLessThanOrEqual(200);
    expect(slug).toMatch(/^betonski-blok-.*-blok-2$/);
  });
});
