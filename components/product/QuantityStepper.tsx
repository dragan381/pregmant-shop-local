"use client";

import { useId, type KeyboardEvent } from "react";
import { Minus, Plus } from "lucide-react";
import type { QuantityField } from "@/hooks/use-quantity-field";
import { cn } from "@/lib/utils";

interface QuantityStepperProps {
  field: QuantityField;
  /** Shown after the field and read with its label, for example "kom" or "m²". */
  unit: string;
  /** Accessible name of the field; the product name keeps fields in a list apart. */
  label: string;
  className?: string;
}

const buttonClass =
  "inline-flex h-11 w-11 shrink-0 items-center justify-center text-foreground transition-colors hover:bg-muted focus-visible:relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:text-muted-foreground disabled:hover:bg-transparent";

/**
 * Quantity field with "−" and "+" (FR-016). Decimal input with "," or "." (BR-008); a rejected
 * value is replaced by the previous one and the message appears below the field.
 */
export default function QuantityStepper({ field, unit, label, className }: QuantityStepperProps) {
  const inputId = useId();
  const errorId = useId();

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      field.commit();
    }
  };

  return (
    <div className={cn("min-w-0", className)}>
      <div className="flex items-center gap-2">
        <div className="inline-flex items-center rounded-md border border-input bg-card">
          <button
            type="button"
            onClick={field.decrement}
            disabled={!field.canDecrement}
            aria-label="Smanji količinu"
            className={cn(buttonClass, "rounded-l-md")}
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <label htmlFor={inputId} className="sr-only">
            {`Količina (${unit}): ${label}`}
          </label>
          <input
            id={inputId}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={field.text}
            onChange={(event) => field.setText(event.target.value)}
            onBlur={field.onBlur}
            onKeyDown={onKeyDown}
            aria-invalid={field.error !== null}
            aria-describedby={field.error !== null ? errorId : undefined}
            className="h-11 w-16 border-x border-input bg-card text-center text-base tabular-nums text-foreground focus-visible:relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <button
            type="button"
            onClick={field.increment}
            disabled={!field.canIncrement}
            aria-label="Povećaj količinu"
            className={cn(buttonClass, "rounded-r-md")}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <span className="text-sm text-muted-foreground" aria-hidden="true">
          {unit}
        </span>
      </div>
      {field.error !== null && (
        <p id={errorId} role="alert" className="mt-1 text-sm text-destructive">
          {field.error}
        </p>
      )}
    </div>
  );
}
