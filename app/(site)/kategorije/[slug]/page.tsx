import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import Breadcrumbs, { type Crumb } from "@/components/layout/Breadcrumbs";
import { categoryHref } from "@/components/layout/siteLinks";
import ProductListing from "@/components/listing/ProductListing";
import JsonLd from "@/components/seo/JsonLd";
import {
  DEFAULT_LIST_PARAMS,
  hasFiltersOrSort,
  listUrl,
  parseListParams,
  serialiseListParams,
  type RawSearchParams,
} from "@/lib/catalog/listParams";
import { categoryTrail } from "@/lib/catalog/categoryTree";
import type { CatalogCategory, ListParams } from "@/lib/catalog/types";
import { siteUrl } from "@/lib/env";
import { pagedTitle, productCount } from "@/lib/messages/sr";
import { breadcrumbJsonLd } from "@/lib/seo/jsonLd";
import { buildRobots, NOINDEX_FOLLOW } from "@/lib/seo/robots";
import { getCategories, getCategoryBySlug, listProducts } from "@/services/productService";
import { getSiteSettings } from "@/services/settingsService";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<RawSearchParams>;
}

/**
 * One load per request for `generateMetadata` and the page (React `cache` keys on the primitive
 * arguments), so after the Phase 9 data swap the queries run once.
 */
const loadCategoryPage = cache(async (slug: string, query: string) => {
  const category = await getCategoryBySlug(slug);
  if (category === null) notFound();
  const params: ListParams = parseListParams(new URLSearchParams(query));
  const result = await listProducts({ ...params, categoryId: category.id });
  // The count covers every product of the category and its subcategories, before filters (FR-001).
  const unfilteredTotal = hasFiltersOrSort(params)
    ? (await listProducts({ ...DEFAULT_LIST_PARAMS, categoryId: category.id })).total
    : result.total;
  return { category, params, result, unfilteredTotal };
});

async function load(props: CategoryPageProps) {
  const [{ slug }, raw] = await Promise.all([props.params, props.searchParams]);
  // A category page lists by category only: `q` is not serialised, so a stray one cannot narrow it.
  return loadCategoryPage(slug, serialiseListParams(parseListParams(raw)));
}

const categoryPath = (category: CatalogCategory): string => categoryHref(category.slug);

/**
 * FR-102: the category and each `?strana=N` page have a canonical link to themselves; any filter
 * or sort makes the page `noindex, follow`, decided from the parsed parameters.
 */
export async function generateMetadata(props: CategoryPageProps): Promise<Metadata> {
  const { category, params, result } = await load(props);
  const title = pagedTitle(category.name, result.page);
  const description =
    category.description.trim() !== ""
      ? category.description
      : `${category.name}: ${productCount(result.total)} u ponudi. Pošaljite zahtev za porudžbinu ili nas pozovite.`;

  if (hasFiltersOrSort(params)) {
    return { title, description, robots: buildRobots(NOINDEX_FOLLOW) };
  }
  return {
    title,
    description,
    alternates: { canonical: listUrl(categoryPath(category), { ...params, page: result.page }) },
  };
}

/** Category page (FR-001, FR-138): products of the category and of its subcategories. */
export default async function CategoryPage(props: CategoryPageProps) {
  const [{ category, params, result, unfilteredTotal }, categories, settings] = await Promise.all([
    load(props),
    getCategories(),
    getSiteSettings(),
  ]);
  const subcategories = categories.filter((c) => c.parentId === category.id);
  const trail = categoryTrail(category.id, categories);
  const crumbs: Crumb[] = [
    ...trail.slice(0, -1).map((c) => ({ label: c.name, href: categoryPath(c) })),
    { label: category.name },
  ];

  return (
    <div className="container-boxed py-4 md:py-6">
      {/* FR-101: the same trail as the visible breadcrumbs, with absolute URLs. */}
      <JsonLd data={breadcrumbJsonLd(siteUrl(), trail.map((c) => ({ name: c.name, path: categoryPath(c) })))} />
      <Breadcrumbs items={crumbs} />
      <header className="mb-4">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="text-2xl font-bold text-foreground md:text-3xl">{category.name}</h1>
          <p className="text-sm tabular-nums text-muted-foreground">{productCount(unfilteredTotal)}</p>
        </div>
        {category.description.trim() !== "" && (
          <p className="mt-2 max-w-3xl text-sm text-foreground md:text-base">{category.description}</p>
        )}
        {subcategories.length > 0 && (
          <nav aria-label="Podkategorije" className="mt-3">
            <ul className="flex flex-wrap gap-2">
              {subcategories.map((sub) => (
                <li key={sub.id}>
                  <Link
                    href={categoryPath(sub)}
                    className="inline-flex h-11 items-center rounded-full border border-input bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {sub.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>
      <ProductListing
        result={result}
        params={params}
        basePath={categoryPath(category)}
        isSearch={false}
        categories={categories}
        phone={settings.phone}
      />
    </div>
  );
}
