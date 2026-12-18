import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Page numbers to show: first, last and two around the current page; null marks a gap. */
export function pageWindow(page: number, pageCount: number): (number | null)[] {
  const wanted = new Set([1, pageCount, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pageCount));
  const pages = [...wanted].sort((a, b) => a - b);
  const result: (number | null)[] = [];
  for (const [index, n] of pages.entries()) {
    if (index > 0 && n - pages[index - 1] > 1) result.push(null);
    result.push(n);
  }
  return result;
}

const itemClass =
  "inline-flex h-11 min-w-11 items-center justify-center gap-1 rounded-md px-3 text-sm font-medium tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/**
 * Plain links with `?strana=N` (FR-002, FR-003), so every page can be shared and crawled
 * (FR-102). Nothing is rendered for a single page.
 */
export default function Pagination({
  page,
  pageCount,
  hrefFor,
}: {
  page: number;
  pageCount: number;
  hrefFor: (page: number) => string;
}) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label="Stranice" className="mt-6 flex flex-wrap items-center justify-center gap-1">
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} rel="prev" className={cn(itemClass, "text-foreground hover:bg-muted")}>
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Prethodna
        </Link>
      ) : null}
      {pageWindow(page, pageCount).map((n, index) =>
        n === null ? (
          <span key={`gap-${index}`} className="px-1 text-muted-foreground" aria-hidden="true">
            …
          </span>
        ) : n === page ? (
          <span key={n} aria-current="page" className={cn(itemClass, "border border-foreground text-foreground")}>
            <span className="sr-only">Strana </span>
            {n}
          </span>
        ) : (
          <Link key={n} href={hrefFor(n)} className={cn(itemClass, "text-foreground hover:bg-muted")}>
            <span className="sr-only">Strana </span>
            {n}
          </Link>
        ),
      )}
      {page < pageCount ? (
        <Link href={hrefFor(page + 1)} rel="next" className={cn(itemClass, "text-foreground hover:bg-muted")}>
          Sledeća
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      ) : null}
    </nav>
  );
}
