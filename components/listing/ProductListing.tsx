import ProductItem from "@/components/product/ProductItem";
import { hasFiltersOrSort, listUrl, resetListParams } from "@/lib/catalog/listParams";
import type { CatalogCategory, CategoryIcon, ListParams, ListResult } from "@/lib/catalog/types";
import { productCount } from "@/lib/messages/sr";
import { EmptyState, SearchEmpty } from "./EmptyStates";
import FiltersPanel from "./FiltersPanel";
import FiltersSheet from "./FiltersSheet";
import Pagination from "./Pagination";
import SortSelect from "./SortSelect";

interface ProductListingProps {
  result: ListResult;
  params: ListParams;
  basePath: string;
  /** The search page keeps `q` in every URL and shows the FR-032 state when nothing matches. */
  isSearch: boolean;
  /** All categories: icons for the no-photo placeholder, and links in the FR-032 state. */
  categories: CatalogCategory[];
  phone: string;
}

/**
 * The list shared by category and search pages (FR-028): filters in a sidebar from `lg` up and in
 * a bottom sheet below it, sort, 24 products per page and page links. Server-rendered; the URL is
 * the only list state (ADR-001).
 */
export default function ProductListing({ result, params, basePath, isSearch, categories, phone }: ProductListingProps) {
  const location = { basePath, keepQuery: isSearch };
  const shown = { ...params, page: result.page };
  const icons = new Map<string, CategoryIcon>(categories.map((category) => [category.id, category.icon]));
  const filtered = hasFiltersOrSort(params);

  // A search that finds nothing without filters has nothing to filter or sort (FR-032).
  if (result.total === 0 && isSearch && !filtered) {
    return <SearchEmpty categories={categories.filter((category) => category.parentId === null)} phone={phone} />;
  }

  return (
    <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-8">
      <section aria-labelledby="filteri-naslov" className="hidden lg:block">
        <div className="sticky top-[calc(var(--header-height)+1rem)] max-h-[calc(100dvh-var(--header-height)-2rem)] overflow-y-auto rounded-lg border border-border bg-card p-4">
          <h2 id="filteri-naslov" className="mb-3 text-base font-semibold text-foreground">
            Filteri
          </h2>
          <FiltersPanel params={params} brandOptions={result.brandOptions} {...location} />
        </div>
      </section>

      <div className="min-w-0">
        {/* Filters and sort change the list without a page load; screen readers hear the new count. */}
        <p className="sr-only" aria-live="polite">
          {productCount(result.total)}
        </p>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <FiltersSheet params={params} brandOptions={result.brandOptions} total={result.total} {...location} />
          <div className="ml-auto">
            <SortSelect params={params} {...location} />
          </div>
        </div>

        {result.total === 0 ? (
          <EmptyState resetHref={listUrl(basePath, resetListParams(params), location)} phone={phone} />
        ) : (
          <>
            <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3" data-testid="product-list">
              {result.items.map((product, index) => (
                <li key={product.id}>
                  <ProductItem product={product} icon={icons.get(product.categoryId)} phone={phone} eager={index < 3} />
                </li>
              ))}
            </ul>
            <Pagination
              page={result.page}
              pageCount={result.pageCount}
              hrefFor={(page) => listUrl(basePath, { ...shown, page }, location)}
            />
          </>
        )}
      </div>
    </div>
  );
}
