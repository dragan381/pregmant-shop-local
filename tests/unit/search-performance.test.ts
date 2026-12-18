import { describe, expect, it } from "vitest";
import { placeholderCategories, placeholderProducts } from "@/data/placeholder";
import { DEFAULT_LIST_PARAMS } from "@/lib/catalog/listParams";
import { applyListQuery } from "@/lib/catalog/listQuery";
import type { CatalogProduct, ListQuery } from "@/lib/catalog/types";

/**
 * NFR-004: search over a catalogue of 500 products, p95 ≤ 1 s for 100 queries. The engine runs in
 * memory (ADR-001, A3), so this measures the same code every list page uses.
 */
function catalogueOf(size: number): CatalogProduct[] {
  return Array.from({ length: size }, (_, index) => {
    const base = placeholderProducts[index % placeholderProducts.length];
    const round = Math.floor(index / placeholderProducts.length);
    return {
      ...base,
      id: String(10_000 + index),
      sku: `${base.sku}-${round}`,
      slug: `${base.slug}-${round}`,
      name: round === 0 ? base.name : `${base.name} v${round}`,
    };
  });
}

const QUERIES = ["celicni cekic", "cem-001", "ceresit cm 11", "djubrivo", "lepak", "stiropor 10", "boja bela", "xyzzy", "25 kg", "pl"];

function percentile(sorted: number[], p: number): number {
  return sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)];
}

describe("search performance (NFR-004)", () => {
  it("answers 100 queries over 500 products with p95 ≤ 1 s", () => {
    const products = catalogueOf(500);
    expect(products).toHaveLength(500);
    const timings: number[] = [];

    for (let run = 0; run < 100; run++) {
      const query: ListQuery = {
        ...DEFAULT_LIST_PARAMS,
        q: QUERIES[run % QUERIES.length],
        sort: run % 2 === 0 ? "naziv-az" : "cena-rastuce",
        onlyAvailable: run % 3 === 0,
        categoryId: null,
      };
      const start = performance.now();
      applyListQuery(products, placeholderCategories, query);
      timings.push(performance.now() - start);
    }

    timings.sort((a, b) => a - b);
    expect(percentile(timings, 95)).toBeLessThanOrEqual(1000);
  });
});
