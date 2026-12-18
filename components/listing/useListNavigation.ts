"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { listUrl, parseListParams } from "@/lib/catalog/listParams";
import type { ListParams } from "@/lib/catalog/types";

export interface ListLocation {
  /** `/kategorije/izolacija` or `/pretraga`. */
  basePath: string;
  /** True on the search page, where `q` stays in the URL. */
  keepQuery: boolean;
}

/**
 * Client navigation for filters and sort: the URL is the only list state (ADR-001, FR-003). Every
 * value goes through `parseListParams` before it reaches the URL (NFR-036), and every change
 * returns to page 1 (FR-004). The scroll position is kept, so the open filters stay in view.
 */
export function useListNavigation({ basePath, keepQuery }: ListLocation) {
  const router = useRouter();

  const navigate = useCallback(
    (params: ListParams) => router.push(listUrl(basePath, { ...params, page: 1 }, { keepQuery }), { scroll: false }),
    [router, basePath, keepQuery],
  );

  /**
   * Reads a filter or sort form as the no-JavaScript GET submit would send it, navigates, and
   * returns the parsed state, so the form can show what was applied (a dropped price, for example).
   */
  const submitForm = useCallback(
    (form: HTMLFormElement): ListParams => {
      const query = new URLSearchParams();
      for (const [name, value] of new FormData(form)) {
        if (typeof value === "string") query.append(name, value);
      }
      const parsed = parseListParams(query);
      navigate(parsed);
      return parsed;
    },
    [navigate],
  );

  return { navigate, submitForm };
}
