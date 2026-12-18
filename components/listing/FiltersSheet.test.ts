import { describe, expect, it } from "vitest";
import { DEFAULT_LIST_PARAMS } from "@/lib/catalog/listParams";
import { activeFilterCount } from "./FiltersSheet";

describe("activeFilterCount", () => {
  it("counts availability, price and brand as one group each; sort and page do not count", () => {
    expect(activeFilterCount(DEFAULT_LIST_PARAMS)).toBe(0);
    expect(activeFilterCount({ ...DEFAULT_LIST_PARAMS, sort: "cena-rastuce", page: 3 })).toBe(0);
    expect(activeFilterCount({ ...DEFAULT_LIST_PARAMS, onlyAvailable: true })).toBe(1);
    expect(activeFilterCount({ ...DEFAULT_LIST_PARAMS, priceFrom: 10, priceTo: 100 })).toBe(1);
    expect(activeFilterCount({ ...DEFAULT_LIST_PARAMS, onlyAvailable: true, priceTo: 1, brands: ["a", "b"] })).toBe(3);
  });
});
