"use client";

import { useEffect, useId, useRef, type FormEvent } from "react";
import { hasFiltersOrSort, MAX_PRICE, resetListParams, serialiseListParams } from "@/lib/catalog/listParams";
import type { BrandOption, ListParams } from "@/lib/catalog/types";
import { resetFilters } from "@/lib/messages/sr";
import HiddenListInputs from "./HiddenListInputs";
import { useListNavigation, type ListLocation } from "./useListNavigation";

interface FiltersPanelProps extends ListLocation {
  params: ListParams;
  brandOptions: BrandOption[];
}

const checkboxRowClass =
  "flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2 text-sm text-foreground hover:bg-muted";
// A ticked box in charcoal: the brand orange is about 2.4:1 on white, below 3:1 (WCAG 1.4.11).
const checkboxClass = "h-5 w-5 shrink-0 accent-foreground";
const priceInputClass =
  "h-11 w-full min-w-0 rounded-md border border-input bg-card px-3 text-base tabular-nums text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/**
 * The list filters (FR-005, FR-006, FR-008), shared by the desktop sidebar and the phone sheet.
 * One GET form: without JavaScript it submits to the same page; with JavaScript a ticked box
 * applies at once and the price fields apply on Enter or "Primeni", through `parseListParams`.
 */
const priceText = (price: number | null): string => (price === null ? "" : String(price));

export default function FiltersPanel({ params, brandOptions, basePath, keepQuery }: FiltersPanelProps) {
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const { navigate, submitForm } = useListNavigation({ basePath, keepQuery });
  const stateKey = serialiseListParams(params, { keepQuery });
  const filtered = hasFiltersOrSort(params);

  // The inputs are uncontrolled, so a ticked box responds at once. When the URL state changes
  // (navigation, "Resetuj filtere", Back) they are set to match it without remounting, so keyboard
  // focus stays on the control just used. A price field being typed in is left alone.
  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    for (const element of Array.from(form.elements)) {
      if (!(element instanceof HTMLInputElement)) continue;
      if (element.name === "dostupno") element.checked = params.onlyAvailable;
      if (element.name === "brend") element.checked = params.brands.includes(element.value);
      if (element === document.activeElement) continue;
      if (element.name === "cenaOd") element.value = priceText(params.priceFrom);
      if (element.name === "cenaDo") element.value = priceText(params.priceTo);
    }
    // stateKey stands for every field of params read above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stateKey]);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const applied = submitForm(form);
    // A price the parser dropped ("-5", "1000.5") disappears at once, so the field never shows a
    // value that is not applied.
    for (const [name, value] of [["cenaOd", applied.priceFrom], ["cenaDo", applied.priceTo]] as const) {
      const input = form.elements.namedItem(name);
      if (input instanceof HTMLInputElement) input.value = priceText(value);
    }
  };
  const applyNow = (event: FormEvent<HTMLInputElement>) => event.currentTarget.form?.requestSubmit();

  return (
    <form
      ref={formRef}
      action={basePath}
      method="get"
      noValidate
      onSubmit={onSubmit}
      className="flex flex-col gap-5"
    >
      <HiddenListInputs params={params} keepQuery={keepQuery} omit={["dostupno", "cenaOd", "cenaDo", "brend"]} />

      <fieldset>
        <legend className="mb-1 text-sm font-semibold text-foreground">Dostupnost</legend>
        <label className={checkboxRowClass}>
          <input
            type="checkbox"
            name="dostupno"
            value="1"
            defaultChecked={params.onlyAvailable}
            onChange={applyNow}
            className={checkboxClass}
          />
          Sakrij nedostupne
        </label>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-foreground">Cena (RSD)</legend>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor={`${id}-od`} className="mb-1 block text-sm text-muted-foreground">
              Cena od
            </label>
            <input
              id={`${id}-od`}
              name="cenaOd"
              type="number"
              inputMode="numeric"
              min={0}
              max={MAX_PRICE}
              step={1}
              defaultValue={params.priceFrom ?? ""}
              className={priceInputClass}
            />
          </div>
          <div>
            <label htmlFor={`${id}-do`} className="mb-1 block text-sm text-muted-foreground">
              Cena do
            </label>
            <input
              id={`${id}-do`}
              name="cenaDo"
              type="number"
              inputMode="numeric"
              min={0}
              max={MAX_PRICE}
              step={1}
              defaultValue={params.priceTo ?? ""}
              className={priceInputClass}
            />
          </div>
        </div>
        <button
          type="submit"
          className="mt-2 inline-flex h-11 w-full items-center justify-center rounded-md border border-input bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Primeni
        </button>
      </fieldset>

      {brandOptions.length > 0 && (
        <fieldset>
          <legend className="mb-1 text-sm font-semibold text-foreground">Brend</legend>
          <ul>
            {brandOptions.map((option) => (
              <li key={option.key}>
                <label className={checkboxRowClass}>
                  <input
                    type="checkbox"
                    name="brend"
                    value={option.key}
                    defaultChecked={params.brands.includes(option.key)}
                    onChange={applyNow}
                    className={checkboxClass}
                  />
                  <span className="flex-1">{option.label}</span>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {option.count}
                    <span className="sr-only"> proizvoda</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
      )}

      {/* Always rendered, so focus stays on it after a reset; inactive while nothing is set. */}
      <button
        type="button"
        aria-disabled={!filtered}
        onClick={() => {
          if (filtered) navigate(resetListParams(params));
        }}
        className="inline-flex h-11 items-center justify-center rounded-md px-4 text-sm font-medium text-accent-text underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-disabled:cursor-not-allowed aria-disabled:text-muted-foreground aria-disabled:no-underline"
      >
        {resetFilters}
      </button>
    </form>
  );
}
