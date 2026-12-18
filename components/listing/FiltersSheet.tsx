"use client";

import { SlidersHorizontal } from "lucide-react";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import type { BrandOption, ListParams } from "@/lib/catalog/types";
import { productCount } from "@/lib/messages/sr";
import FiltersPanel from "./FiltersPanel";
import type { ListLocation } from "./useListNavigation";

interface FiltersSheetProps extends ListLocation {
  params: ListParams;
  brandOptions: BrandOption[];
  /** Products matching the current filters, for the close button. */
  total: number;
}

/** Number of filter groups in use: availability, price and brand (shown on the "Filteri" button). */
export function activeFilterCount(params: ListParams): number {
  return (
    Number(params.onlyAvailable) +
    Number(params.priceFrom !== null || params.priceTo !== null) +
    Number(params.brands.length > 0)
  );
}

/**
 * "Filteri" opens the filters in a bottom sheet on phones and tablets (FR-012); from `lg` up the
 * same panel sits in the sidebar instead. The sheet stays open while filters apply, so several can
 * be set in a row; the list updates behind it.
 */
export default function FiltersSheet({ params, brandOptions, total, basePath, keepQuery }: FiltersSheetProps) {
  const active = activeFilterCount(params);
  return (
    <Sheet>
      <SheetTrigger asChild>
        <button
          type="button"
          className="inline-flex h-11 items-center gap-2 rounded-md border border-input bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          Filteri
          {active > 0 && (
            <span className="rounded-full bg-primary px-2 text-xs font-semibold tabular-nums text-primary-foreground">
              <span className="sr-only">, aktivno: </span>
              {active}
            </span>
          )}
        </button>
      </SheetTrigger>
      <SheetContent side="bottom" className="flex max-h-[85dvh] flex-col gap-0 rounded-t-lg p-0">
        <div className="border-b border-border px-4 py-3 pr-14">
          <SheetTitle>Filteri</SheetTitle>
          <SheetDescription className="sr-only">Izmene se primenjuju odmah.</SheetDescription>
        </div>
        <div className="overflow-y-auto px-4 py-4">
          <FiltersPanel params={params} brandOptions={brandOptions} basePath={basePath} keepQuery={keepQuery} />
        </div>
        <div className="border-t border-border px-4 py-3">
          <SheetClose asChild>
            <button
              type="button"
              className="inline-flex h-11 w-full items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              {`Prikaži ${productCount(total)}`}
            </button>
          </SheetClose>
        </div>
      </SheetContent>
    </Sheet>
  );
}
