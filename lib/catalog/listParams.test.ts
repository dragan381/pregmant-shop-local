import { describe, expect, it } from "vitest";
import {
  changeListParams,
  DEFAULT_LIST_PARAMS,
  hasFiltersOrSort,
  MAX_BRANDS,
  parseListParams,
  resetListParams,
  serialiseListParams,
} from "./listParams";
import type { ListParams } from "./types";

const parse = (query: string) => parseListParams(new URLSearchParams(query));

describe("parseListParams (FR-003)", () => {
  it("gives the defaults for an empty query", () => {
    expect(parse("")).toEqual(DEFAULT_LIST_PARAMS);
  });

  it("reads every parameter", () => {
    expect(parse("strana=3&sort=cena-rastuce&dostupno=1&cenaOd=100&cenaDo=1000&brend=ceresit,knauf&q=lepak")).toEqual({
      page: 3,
      sort: "cena-rastuce",
      onlyAvailable: true,
      priceFrom: 100,
      priceTo: 1000,
      brands: ["ceresit", "knauf"],
      q: "lepak",
    });
  });

  it("treats empty values as no filter (`?cenaOd=&sort=`)", () => {
    expect(parse("cenaOd=&cenaDo=&sort=&strana=&brend=&dostupno=")).toEqual(DEFAULT_LIST_PARAMS);
  });

  it("parses repeated and comma-joined brend the same way, ignoring empties and duplicates", () => {
    expect(parse("brend=ceresit&brend=knauf").brands).toEqual(["ceresit", "knauf"]);
    expect(parse("brend=ceresit,knauf").brands).toEqual(["ceresit", "knauf"]);
    expect(parse("brend=ceresit,,knauf&brend=&brend=Ceresit").brands).toEqual(["ceresit", "knauf"]);
  });

  it("normalises brand keys (BR-022)", () => {
    expect(parse("brend=%C5%A0umadija%20Kolor").brands).toEqual(["sumadija kolor"]);
  });

  it("drops invalid values and falls back to the defaults (NFR-036)", () => {
    expect(parse("strana=0").page).toBe(1);
    expect(parse("strana=-2").page).toBe(1);
    expect(parse("strana=2.5").page).toBe(1);
    expect(parse("strana=1001").page).toBe(1);
    expect(parse("sort=DROP%20TABLE").sort).toBe("naziv-az");
    expect(parse("cenaOd=abc").priceFrom).toBeNull();
    expect(parse("cenaOd=-5").priceFrom).toBeNull();
    expect(parse("cenaDo=10000001").priceTo).toBeNull();
    expect(parse("dostupno=da").onlyAvailable).toBe(false);
  });

  it("cuts q at 100 characters and trims it", () => {
    expect(parse(`q=${"a".repeat(250)}`).q).toHaveLength(100);
    expect(parse("q=%20%20lepak%20%20").q).toBe("lepak");
  });

  it("limits the number and length of brand keys", () => {
    const many = Array.from({ length: 30 }, (_, i) => `b${i}`).join(",");
    expect(parse(`brend=${many}`).brands).toHaveLength(MAX_BRANDS);
    expect(parse(`brend=${"x".repeat(300)}`).brands[0]).toHaveLength(100);
  });

  it("accepts the record form a Next.js page receives", () => {
    expect(parseListParams({ strana: "2", brend: ["ceresit", "knauf"], q: undefined })).toMatchObject({
      page: 2,
      brands: ["ceresit", "knauf"],
      q: "",
    });
  });
});

describe("serialiseListParams", () => {
  it("writes nothing for the defaults", () => {
    expect(serialiseListParams(DEFAULT_LIST_PARAMS)).toBe("");
  });

  it("writes brend as one comma-joined value", () => {
    expect(serialiseListParams({ ...DEFAULT_LIST_PARAMS, brands: ["ceresit", "knauf"] })).toBe("brend=ceresit,knauf");
  });

  it("round-trips every parameter (opening the URL shows the same list)", () => {
    const params: ListParams = {
      page: 2,
      sort: "cena-opadajuce",
      onlyAvailable: true,
      priceFrom: 0,
      priceTo: 1000,
      brands: ["ceresit", "sumadija kolor"],
      q: "lepak za",
    };
    expect(parseListParams(new URLSearchParams(serialiseListParams(params, { keepQuery: true })))).toEqual(params);
  });

  it("leaves q out on category pages and keeps it on the search page", () => {
    const params = { ...DEFAULT_LIST_PARAMS, q: "lepak" };
    expect(serialiseListParams(params)).toBe("");
    expect(serialiseListParams(params, { keepQuery: true })).toBe("q=lepak");
  });
});

describe("changing and resetting (FR-004, FR-009)", () => {
  const onPage3: ListParams = { ...DEFAULT_LIST_PARAMS, page: 3, q: "cement" };

  it("returns to page 1 on any filter or sort change", () => {
    expect(changeListParams(onPage3, { onlyAvailable: true }).page).toBe(1);
    expect(changeListParams(onPage3, { sort: "cena-rastuce" }).page).toBe(1);
    expect(changeListParams(onPage3, { priceTo: 1000 })).toMatchObject({ page: 1, priceTo: 1000, q: "cement" });
  });

  it("produces the US-002 URL after the change", () => {
    const changed = changeListParams(changeListParams({ ...DEFAULT_LIST_PARAMS, page: 2 }, { onlyAvailable: true }), {
      priceTo: 1000,
    });
    expect(serialiseListParams(changed)).toBe("dostupno=1&cenaDo=1000");
  });

  it("clears filters and sort and keeps the search query", () => {
    const filtered: ListParams = {
      page: 4,
      sort: "cena-rastuce",
      onlyAvailable: true,
      priceFrom: 5,
      priceTo: 50,
      brands: ["knauf"],
      q: "cement",
    };
    expect(resetListParams(filtered)).toEqual({ ...DEFAULT_LIST_PARAMS, q: "cement" });
  });

  it("knows when a page must be noindex (FR-102)", () => {
    expect(hasFiltersOrSort(DEFAULT_LIST_PARAMS)).toBe(false);
    expect(hasFiltersOrSort({ ...DEFAULT_LIST_PARAMS, page: 2, q: "x" })).toBe(false);
    expect(hasFiltersOrSort({ ...DEFAULT_LIST_PARAMS, sort: "cena-rastuce" })).toBe(true);
    expect(hasFiltersOrSort({ ...DEFAULT_LIST_PARAMS, onlyAvailable: true })).toBe(true);
    expect(hasFiltersOrSort({ ...DEFAULT_LIST_PARAMS, priceFrom: 1 })).toBe(true);
    expect(hasFiltersOrSort({ ...DEFAULT_LIST_PARAMS, priceTo: 1 })).toBe(true);
    expect(hasFiltersOrSort({ ...DEFAULT_LIST_PARAMS, brands: ["a"] })).toBe(true);
  });
});
