import { serialiseListParams } from "@/lib/catalog/listParams";
import type { ListParams } from "@/lib/catalog/types";

/**
 * Hidden fields that carry the rest of the list state through a GET form, so the filter form and
 * the sort form each keep the other's values when submitted (no-JavaScript fallback). The page is
 * never carried: a change returns to page 1 (FR-004).
 */
export default function HiddenListInputs({
  params,
  keepQuery,
  omit,
}: {
  params: ListParams;
  keepQuery: boolean;
  /** Names the surrounding form already has its own controls for. */
  omit: readonly string[];
}) {
  const entries = [...new URLSearchParams(serialiseListParams({ ...params, page: 1 }, { keepQuery }))].filter(
    ([name]) => !omit.includes(name),
  );
  return (
    <>
      {entries.map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
    </>
  );
}
