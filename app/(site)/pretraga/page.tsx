import type { Metadata } from "next";
import ProductListing from "@/components/listing/ProductListing";
import { parseListParams, type RawSearchParams } from "@/lib/catalog/listParams";
import { isQueryTooShort } from "@/lib/catalog/search";
import { productCount, queryTooShort, searchDescription, searchTitle } from "@/lib/messages/sr";
import { buildRobots, NOINDEX_FOLLOW } from "@/lib/seo/robots";
import { getCategories, listProducts } from "@/services/productService";
import { getSiteSettings } from "@/services/settingsService";

interface SearchPageProps {
  searchParams: Promise<RawSearchParams>;
}

/** Search results are never indexed, whatever the query (FR-102). */
export async function generateMetadata({ searchParams }: SearchPageProps): Promise<Metadata> {
  const { q } = parseListParams(await searchParams);
  return {
    title: searchTitle(q),
    description: searchDescription,
    robots: buildRobots(NOINDEX_FOLLOW),
  };
}

/**
 * Search results (FR-028 to FR-032) with the same list, filters, sort and pages as a category.
 * A query under 2 characters, an empty one included, lists nothing (FR-031).
 */
export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = parseListParams(await searchParams);
  const [categories, settings] = await Promise.all([getCategories(), getSiteSettings()]);
  const tooShort = isQueryTooShort(params.q);
  const result = tooShort ? null : await listProducts({ ...params, categoryId: null });

  return (
    <div className="container-boxed py-4 md:py-6">
      <header className="mb-4">
        <h1 className="text-2xl font-bold text-foreground md:text-3xl">
          {params.q === "" ? "Pretraga" : `Rezultati pretrage za „${params.q}“`}
        </h1>
        {result !== null && <p className="mt-1 text-sm tabular-nums text-muted-foreground">{productCount(result.total)}</p>}
      </header>
      {result === null ? (
        <p role="status" className="rounded-lg border border-border bg-card px-4 py-6 text-center text-base text-foreground">
          {queryTooShort}
        </p>
      ) : (
        <ProductListing
          result={result}
          params={params}
          basePath="/pretraga"
          isSearch
          categories={categories}
          phone={settings.phone}
        />
      )}
    </div>
  );
}
