import type { Metadata } from "next";
import Link from "next/link";
import { Phone } from "lucide-react";
import SearchField from "@/components/layout/SearchField";
import { categoryHref } from "@/components/layout/siteLinks";
import { notFoundDescription, notFoundText, notFoundTitle } from "@/lib/messages/sr";
import { telHref } from "@/lib/settings/contact";
import { getTopLevelCategories } from "@/services/productService";
import { getSiteSettings } from "@/services/settingsService";

export const metadata: Metadata = { title: notFoundTitle, description: notFoundDescription };

/**
 * Serbian "not found" page (FR-064) for `notFound()` in the shop: an unknown product, category or
 * info page. A Server Component only: Next sends this file with every route of the segment, so it
 * must not pull client code into every page. Next adds `noindex` to the 404 response.
 */
export default async function NotFound() {
  const [categories, settings] = await Promise.all([getTopLevelCategories(), getSiteSettings()]);
  const tel = telHref(settings.phone);

  return (
    <div className="container-boxed py-8 md:py-12">
      <h1 className="text-2xl font-bold text-foreground md:text-3xl">{notFoundTitle}</h1>
      <p className="mt-2 text-base text-foreground">{notFoundText}</p>
      <SearchField id="not-found-search" landmarkLabel="Pretraga na stranici greške" className="mt-6 max-w-xl" />

      <nav aria-labelledby="nije-pronadjeno-kategorije" className="mt-8">
        <h2 id="nije-pronadjeno-kategorije" className="mb-2 text-lg font-semibold text-foreground">
          Pogledajte kategorije
        </h2>
        <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <li key={category.id}>
              <Link
                href={categoryHref(category.slug)}
                className="flex min-h-11 items-center rounded-md px-2 text-base text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {category.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-8 flex flex-wrap gap-2">
        <Link
          href="/"
          className="inline-flex h-11 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          Početna strana
        </Link>
        {tel !== null && (
          <a
            href={tel}
            className="inline-flex h-11 items-center gap-2 rounded-md border border-input bg-card px-4 text-sm font-medium tabular-nums text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            {settings.phone}
          </a>
        )}
      </div>
    </div>
  );
}
