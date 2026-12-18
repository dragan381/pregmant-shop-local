import { describe, expect, it } from "vitest";
import { pagedTitle, pluralSr, productCount, searchTitle } from "./sr";

describe("pluralSr", () => {
  it.each([
    [1, "one"],
    [21, "one"],
    [101, "one"],
    [2, "few"],
    [4, "few"],
    [24, "few"],
    [0, "many"],
    [5, "many"],
    [11, "many"],
    [12, "many"],
    [14, "many"],
    [111, "many"],
    [30, "many"],
  ])("%i takes the %s form", (count, form) => {
    expect(pluralSr(count, "one", "few", "many")).toBe(form);
  });
});

describe("list texts (FR-001, FR-102)", () => {
  it("counts products", () => {
    expect(productCount(1)).toBe("1 proizvod");
    expect(productCount(3)).toBe("3 proizvoda");
    expect(productCount(30)).toBe("30 proizvoda");
  });

  it("adds the page number only after the first page", () => {
    expect(pagedTitle("Izolacija", 1)).toBe("Izolacija");
    expect(pagedTitle("Izolacija", 2)).toBe("Izolacija – strana 2");
  });

  it("titles the search page", () => {
    expect(searchTitle("cement")).toBe("Pretraga: cement");
    expect(searchTitle("")).toBe("Pretraga");
  });
});
