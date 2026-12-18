"use client";

import { useEffect, useId, useRef, useState, type ChangeEvent } from "react";
import { changeListParams } from "@/lib/catalog/listParams";
import { SORT_KEYS, type ListParams, type SortKey } from "@/lib/catalog/types";
import HiddenListInputs from "./HiddenListInputs";
import { useListNavigation, type ListLocation } from "./useListNavigation";

const SORT_DELAY_MS = 300;

const SORT_LABELS: Record<SortKey, string> = {
  "naziv-az": "Naziv A–Ž",
  "naziv-za": "Naziv Ž–A",
  "cena-rastuce": "Cena rastuće",
  "cena-opadajuce": "Cena opadajuće",
};

/**
 * Sort order (FR-007, FR-122): a native select, accessible and usable without JavaScript (a GET
 * form with a "Primeni" button inside `<noscript>`). With JavaScript a change applies at once.
 */
export default function SortSelect({ params, basePath, keepQuery }: ListLocation & { params: ListParams }) {
  const id = useId();
  const { navigate } = useListNavigation({ basePath, keepQuery });
  // Shows the choice at once, before the new list arrives; follows the URL when it changes.
  const [selected, setSelected] = useState<SortKey>(params.sort);
  const [urlSort, setUrlSort] = useState<SortKey>(params.sort);
  if (urlSort !== params.sort) {
    setUrlSort(params.sort);
    setSelected(params.sort);
  }

  // On Windows, arrow keys on a closed select fire a change per step; only the last one navigates.
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current !== null) clearTimeout(timer.current);
  }, []);

  const onChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const sort = SORT_KEYS.find((key) => key === event.target.value);
    if (!sort) return;
    setSelected(sort);
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = setTimeout(() => navigate(changeListParams(params, { sort })), SORT_DELAY_MS);
  };

  return (
    <form action={basePath} method="get" className="flex items-center gap-2">
      <HiddenListInputs params={params} keepQuery={keepQuery} omit={["sort"]} />
      <label htmlFor={id} className="text-sm text-muted-foreground">
        Sortiraj
      </label>
      <select
        id={id}
        name="sort"
        value={selected}
        onChange={onChange}
        className="h-11 rounded-md border border-input bg-card px-3 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:text-sm"
      >
        {SORT_KEYS.map((key) => (
          <option key={key} value={key}>
            {SORT_LABELS[key]}
          </option>
        ))}
      </select>
      <noscript>
        <button type="submit" className="h-11 rounded-md border border-input bg-card px-3 text-sm font-medium">
          Primeni
        </button>
      </noscript>
    </form>
  );
}
