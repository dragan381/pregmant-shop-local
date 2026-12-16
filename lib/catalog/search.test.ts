import { describe, expect, it } from "vitest";
import { placeholderCategories, placeholderProducts } from "@/data/placeholder";
import { DEFAULT_LIST_PARAMS } from "./listParams";
import { applyListQuery } from "./listQuery";
import { buildSearchText, isQueryTooShort, matchesWords, normalise, queryWords } from "./search";

function search(q: string) {
  const result = applyListQuery(placeholderProducts, placeholderCategories, {
    ...DEFAULT_LIST_PARAMS,
    categoryId: null,
    q,
  });
  return result;
}

function names(q: string): string[] {
  // Search results are paged; 24 per page is plenty for these specific queries.
  return search(q).items.map((product) => product.name);
}

describe("normalise (FR-030)", () => {
  it("ignores case and diacritics", () => {
    expect(normalise("ČELIČNI Čekić ŠRAF Žica")).toBe("celicni cekic sraf zica");
  });

  it("treats đ, dj and d as the same letter", () => {
    expect(normalise("Đubrivo")).toBe(normalise("djubrivo"));
    expect(normalise("Đubrivo")).toBe(normalise("dubrivo"));
    expect(normalise("DJUBRIVO")).toBe("dubrivo");
  });

  it("maps the multiplication sign to x so 30x60 finds 30×60", () => {
    expect(normalise("30×60")).toBe("30x60");
  });

  it("maps m² to m2 and the one-character lj, nj, dž ligatures to letters", () => {
    expect(normalise("Kabl 3×1,5 mm²")).toBe("kabl 3x1,5 mm2");
    expect(normalise("ǉuska ǌiva ǆak")).toBe("ljuska njiva dzak");
  });
});

describe("queryWords and matching (FR-029)", () => {
  it("splits on any whitespace and keeps punctuation inside words", () => {
    expect(queryWords("  CEM-001   lepak\tza ")).toEqual(["cem-001", "lepak", "za"]);
  });

  it("requires every word, in any order and any field", () => {
    const text = buildSearchText({ name: "Lepak za pločice CM 11", brand: "Ceresit", sku: "LEP-001" });
    expect(matchesWords(text, queryWords("ceresit cm 11"))).toBe(true);
    expect(matchesWords(text, queryWords("11 PLOCICE lep-001"))).toBe(true);
    expect(matchesWords(text, queryWords("ceresit knauf"))).toBe(false);
  });

  it("matches %, _ and \\ literally (NFR-036)", () => {
    const text = buildSearchText({ name: "Popust 10% na_lager", brand: null, sku: "A\\B" });
    expect(matchesWords(text, ["10%"])).toBe(true);
    expect(matchesWords(text, ["na_lager"])).toBe(true);
    expect(matchesWords(text, ["a\\b"])).toBe(true);
    expect(matchesWords(buildSearchText({ name: "abc", brand: null, sku: "X" }), ["%"])).toBe(false);
  });

  it("calls a query under 2 characters too short (FR-031)", () => {
    expect(isQueryTooShort("a")).toBe(true);
    expect(isQueryTooShort(" a ")).toBe(true);
    expect(isQueryTooShort("M8")).toBe(false);
  });
});

describe("US-001 search on the placeholder catalogue", () => {
  it("finds a product without typing diacritics", () => {
    expect(names("celicni cekic")).toContain("Čelični čekić 500 g");
  });

  it("finds a product by šifra in any letter case", () => {
    const result = search("cem-001");
    expect(result.items.map((product) => product.sku)).toEqual(["CEM-001"]);
  });

  it("finds a product by brand and name together", () => {
    expect(names("ceresit cm 11")).toContain("Lepak za pločice CM 11");
  });

  it("finds đ written as dj", () => {
    expect(names("djubrivo")).toContain("Đubrivo NPK 25 kg");
  });

  it("finds m² products when m2 is typed", () => {
    expect(names("pp-y 3x2,5 mm2")).toContain("Kabl PP-Y 3×2,5 mm²");
  });

  it("accepts words in any order", () => {
    expect(names("cekic celicni")).toContain("Čelični čekić 500 g");
  });

  it("shows no list for a one-character query", () => {
    const result = search("a");
    expect(result.queryTooShort).toBe(true);
    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
  });

  it("returns no results for an unknown word", () => {
    expect(search("xyzzy").total).toBe(0);
  });
});
