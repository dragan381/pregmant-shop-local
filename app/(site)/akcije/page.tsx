import type { Metadata } from "next";
import { cache } from "react";
import Breadcrumbs from "@/components/layout/Breadcrumbs";
import ProductListing from "@/components/listing/ProductListing";
import {
  DEFAULT_LIST_PARAMS,
  hasFiltersOrSort,
  listUrl,
  parseListParams,
  serialiseListParams,
  type RawSearchParams,
} from "@/lib/catalog/listParams";
import type { ListParams } from "@/lib/catalog/types";
import { noPromotions, pagedTitle, productCount } from "@/lib/messages/sr";
import { buildRobots, NOINDEX_FOLLOW } from "@/lib/seo/robots";
import { getCategories, listProducts } from "@/services/productService";
import { getSiteSettings } from "@/services/settingsService";

const PATH = "/akcije";
const TITLE = "Akcije";

interface PromotionsPageProps {
  searchParams: Promise<RawSearchParams>;
}

/** One load per request for `generateMetadata` and the page. */
const loadPromotions = cache(async (query: string) => {
  const params: ListParams = parseListParams(new URLSearchParams(query));
  const result = await listProducts({ ...params, categoryId: null, onSaleOnly: true });
  const unfilteredTotal = hasFiltersOrSort(params)
    ? (await listProducts({ ...DEFAULT_LIST_PARAMS, categoryId: null, onSaleOnly: true })).total
    : result.total;
  return { params, result, unfilteredTotal };
});

async function load({ searchParams }: PromotionsPageProps) {
  // Like a category page, `q` is not serialised: searching lives in `/pretraga`.
  return loadPromotions(serialiseListParams(parseListParams(await searchParams)));
}

/** The same canonical and `noindex` rules as a category page (FR-102). */
export async function generateMetadata(props: PromotionsPageProps): Promise<Metadata> {
  const { params, result } = await load(props);
  const title = pagedTitle(TITLE, result.page);
  const description = "Građevinski materijal i alat po akcijskim cenama. Pošaljite zahtev za porudžbinu ili nas pozovite.";
  if (hasFiltersOrSort(params)) return { title, description, robots: buildRobots(NOINDEX_FOLLOW) };
  return { title, description, alternates: { canonical: listUrl(PATH, { ...params, page: result.page }) } };
}

/** All products on promotion (FR-114) with the category page's filters, sort and pages. */
export default async function PromotionsPage(props: PromotionsPageProps) {
  const [{ params, result, unfilteredTotal }, categories, settings] = await Promise.all([
    load(props),
    getCategories(),
    getSiteSettings(),
  ]);

  return (
    <div className="container-boxed py-4 md:py-6">
      <Breadcrumbs items={[{ label: TITLE }]} />
      <header className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h1 className="text-2xl font-bold text-foreground md:text-3xl">{TITLE}</h1>
        <p className="text-sm tabular-nums text-muted-foreground">{productCount(unfilteredTotal)}</p>
      </header>
      {unfilteredTotal === 0 ? (
        <p role="status" className="rounded-lg border border-border bg-card px-4 py-6 text-center text-base text-foreground">
          {noPromotions}
        </p>
      ) : (
        <ProductListing
          result={result}
          params={params}
          basePath={PATH}
          isSearch={false}
          categories={categories}
          phone={settings.phone}
        />
      )}
    </div>
  );
}
