import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

interface SearchFieldProps {
  className?: string;
  /** A second field on the page (home hero, FR-120) needs its own id. */
  id?: string;
  /** Names the search landmark when a page has two of them. */
  landmarkLabel?: string;
}

/**
 * Header search (FR-027): a plain GET form to `/pretraga`, so it works before JavaScript loads.
 * The 100-character cap matches `parseListParams` (NFR-036).
 */
export default function SearchField({ className, id = "site-search", landmarkLabel }: SearchFieldProps) {
  return (
    <form action="/pretraga" method="get" role="search" aria-label={landmarkLabel} className={cn("flex", className)}>
      <label htmlFor={id} className="sr-only">
        Pretraga proizvoda
      </label>
      <input
        id={id}
        name="q"
        type="search"
        maxLength={100}
        autoComplete="off"
        enterKeyHint="search"
        placeholder="Pretražite proizvode, šifru ili brend…"
        className="h-11 min-w-0 flex-1 rounded-l-md border border-r-0 border-input bg-card px-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 md:text-sm"
      />
      <button
        type="submit"
        aria-label="Pretraži"
        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-r-md bg-primary text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
      >
        <Search className="h-5 w-5" aria-hidden="true" />
      </button>
    </form>
  );
}
