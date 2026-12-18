import Link from "next/link";
import { ArrowRight } from "lucide-react";
import ProductItem from "@/components/product/ProductItem";
import type { CatalogProduct, CategoryIcon } from "@/lib/catalog/types";

interface PromoGridProps {
  products: CatalogProduct[];
  /** Category icons for products without a photo (FR-014). */
  icons: Map<string, CategoryIcon>;
  phone: string;
}

/**
 * Up to 8 products on promotion, largest discount first, with a link to `/akcije` (FR-057). The
 * same item as on list pages, so quick ordering works here too. Nothing without promotions.
 */
export default function PromoGrid({ products, icons, phone }: PromoGridProps) {
  if (products.length === 0) return null;
  return (
    <section aria-labelledby="akcije-naslov" className="container-boxed py-6 md:py-8">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="akcije-naslov" className="text-xl font-bold text-foreground md:text-2xl">
          Akcije
        </h2>
        <Link
          href="/akcije"
          className="inline-flex min-h-11 items-center gap-1 rounded-sm text-sm font-medium text-accent-text underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Sve akcije
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
      <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3" data-testid="promo-list">
        {products.map((product) => (
          <li key={product.id}>
            <ProductItem product={product} icon={icons.get(product.categoryId)} phone={phone} headingLevel={3} />
          </li>
        ))}
      </ul>
    </section>
  );
}
