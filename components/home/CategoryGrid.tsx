import Image from "@/components/SiteImage";
import Link from "next/link";
import { categoryHref } from "@/components/layout/siteLinks";
import PlaceholderImage from "@/components/product/PlaceholderImage";
import type { CatalogCategory } from "@/lib/catalog/types";

/**
 * All top-level categories in a grid, never a carousel (FR-056): 2 columns on a phone, 3 on a
 * tablet, 5 on a desktop. The name is the link text, so the image is decorative.
 */
export default function CategoryGrid({ categories }: { categories: CatalogCategory[] }) {
  if (categories.length === 0) return null;
  return (
    <section aria-labelledby="kategorije-naslov" className="container-boxed py-6 md:py-8">
      <h2 id="kategorije-naslov" className="mb-4 text-xl font-bold text-foreground md:text-2xl">
        Kategorije
      </h2>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5" data-testid="category-grid">
        {categories.map((category, index) => (
          <li key={category.id}>
            <Link
              href={categoryHref(category.slug)}
              className="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card transition-colors hover:border-foreground/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="relative block aspect-[4/3] bg-muted">
                {category.image ? (
                  <Image
                    src={category.image.url}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 240px, (min-width: 768px) 33vw, 50vw"
                    loading={index < 5 ? "eager" : "lazy"}
                    className="object-cover"
                  />
                ) : (
                  <PlaceholderImage label="" icon={category.icon} />
                )}
              </span>
              <span className="flex min-h-11 flex-1 items-center px-3 py-2 text-sm font-semibold leading-snug text-foreground group-hover:underline md:text-base">
                {category.name}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
