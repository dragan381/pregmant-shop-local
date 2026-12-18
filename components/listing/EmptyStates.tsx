import Link from "next/link";
import { Phone, SearchX } from "lucide-react";
import type { CatalogCategory } from "@/lib/catalog/types";
import { noResults, resetFilters, searchNotFound } from "@/lib/messages/sr";
import { telHref } from "@/lib/settings/contact";

function PhoneLink({ phone }: { phone: string }) {
  const href = telHref(phone);
  if (href === null) return null;
  return (
    <a
      href={href}
      className="inline-flex h-11 items-center gap-2 rounded-md border border-input bg-card px-4 text-sm font-medium tabular-nums text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Phone className="h-4 w-4" aria-hidden="true" />
      {phone}
    </a>
  );
}

/** A filtered list with no results (FR-011): message, "Resetuj filtere" and the shop's phone. */
export function EmptyState({ resetHref, phone }: { resetHref: string; phone: string }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-lg border border-border bg-card px-4 py-10 text-center">
      <SearchX className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
      <p className="text-base font-medium text-foreground">{noResults}</p>
      <div className="flex flex-wrap justify-center gap-2">
        <Link
          href={resetHref}
          className="inline-flex h-11 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          {resetFilters}
        </Link>
        <PhoneLink phone={phone} />
      </div>
    </div>
  );
}

/** A search with no results and no filters (FR-032): all categories and "Niste našli? Pozovite nas". */
export function SearchEmpty({ categories, phone }: { categories: CatalogCategory[]; phone: string }) {
  return (
    <div className="flex flex-col gap-6 rounded-lg border border-border bg-card px-4 py-8">
      <div className="flex flex-col items-center gap-3 text-center">
        <SearchX className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
        <p className="text-base font-medium text-foreground">{noResults}</p>
        <p className="text-sm text-foreground">{searchNotFound}</p>
        <PhoneLink phone={phone} />
      </div>
      <nav aria-labelledby="predlog-kategorija">
        <h2 id="predlog-kategorija" className="mb-2 text-sm font-semibold text-foreground">
          Pogledajte kategorije
        </h2>
        <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <li key={category.id}>
              <Link
                href={`/kategorije/${category.slug}`}
                className="flex min-h-11 items-center rounded-md px-2 text-sm text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {category.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
