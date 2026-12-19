"use client";

import { useCallback, useRef, useState } from "react";
import { canStepDown, canStepUp, initialQuantity, stepDown, stepUp } from "@/lib/cart/quantityStepper";
import { formatQuantityNumber, parseQuantity } from "@/lib/catalog/format";

export interface QuantityField {
  /** The last accepted quantity. */
  value: number;
  /** What the field shows: the typed text, or the value in BR-021 form ("2,5"). */
  text: string;
  /** The BR-008 message while the last typed text was rejected; null otherwise. */
  error: string | null;
  canDecrement: boolean;
  canIncrement: boolean;
  setText: (text: string) => void;
  increment: () => void;
  decrement: () => void;
  /**
   * Accepts the typed text (BR-008) and returns the quantity, or keeps the previous value, shows
   * the message and returns null. Called on blur, on Enter and before "Dodaj u zahtev".
   */
  commit: () => number | null;
  /** The field's blur handler: commits, unless an add is about to read the typed text itself. */
  onBlur: () => void;
  /**
   * Called on pointer-down of "Dodaj u zahtev": the blur that follows must not replace rejected
   * text by the previous value, or the click would add that value instead of showing BR-008.
   */
  holdForAdd: () => void;
  /** Back to the start value, without a message (after a successful add). */
  reset: () => void;
}

/** State of one quantity field with "−" and "+" (FR-016). */
export function useQuantityField(quantityStep: number | null): QuantityField {
  const start = initialQuantity(quantityStep);
  const [value, setValue] = useState(start);
  const [text, setTextState] = useState(formatQuantityNumber(start));
  const [error, setError] = useState<string | null>(null);
  const heldForAdd = useRef(false);

  const show = useCallback((next: number) => {
    setValue(next);
    setTextState(formatQuantityNumber(next));
    setError(null);
  }, []);

  const commit = useCallback((): number | null => {
    const parsed = parseQuantity(text);
    if (!parsed.ok) {
      setTextState(formatQuantityNumber(value));
      setError(parsed.message);
      return null;
    }
    show(parsed.value);
    return parsed.value;
  }, [text, value, show]);

  const commitForAdd = useCallback((): number | null => {
    heldForAdd.current = false;
    return commit();
  }, [commit]);

  // "+" and "−" start from valid typed text even if the field has not lost focus yet (WebKit does
  // not always blur the field when a button is tapped).
  const current = (): number => {
    const parsed = parseQuantity(text);
    return parsed.ok ? parsed.value : value;
  };

  const base = current();
  return {
    value,
    text,
    error,
    canDecrement: canStepDown(base, quantityStep),
    canIncrement: canStepUp(base, quantityStep),
    setText: setTextState,
    increment: () => show(stepUp(current(), quantityStep)),
    decrement: () => show(stepDown(current(), quantityStep)),
    commit: commitForAdd,
    onBlur: () => {
      // Only the blur that belongs to this add is skipped.
      if (heldForAdd.current) heldForAdd.current = false;
      else commit();
    },
    holdForAdd: () => {
      heldForAdd.current = true;
    },
    reset: () => show(start),
  };
}

/**
 * Quantity field of a cart row (FR-033, D3): shows the line's quantity and reports every accepted
 * change through `onChange` (on "+", "−", blur or Enter). "−" stops at the step, so a line is only
 * removed by its remove button. A change from elsewhere (another tab, an add from a list) replaces
 * the shown value.
 */
export function useLineQuantityField(
  quantity: number,
  quantityStep: number | null,
  onChange: (quantity: number) => void,
): QuantityField {
  const [text, setTextState] = useState(formatQuantityNumber(quantity));
  const [error, setError] = useState<string | null>(null);
  const [shown, setShown] = useState(quantity);

  // Adjusting state during render (not in an effect) keeps the field in step without a flash.
  if (shown !== quantity) {
    setShown(quantity);
    setTextState(formatQuantityNumber(quantity));
    setError(null);
  }

  const accept = (next: number) => {
    setTextState(formatQuantityNumber(next));
    setError(null);
    if (next !== quantity) onChange(next);
  };

  const commit = (): number | null => {
    const parsed = parseQuantity(text);
    if (!parsed.ok) {
      setTextState(formatQuantityNumber(quantity));
      setError(parsed.message);
      return null;
    }
    accept(parsed.value);
    return parsed.value;
  };

  const current = (): number => {
    const parsed = parseQuantity(text);
    return parsed.ok ? parsed.value : quantity;
  };

  const base = current();
  return {
    value: quantity,
    text,
    error,
    canDecrement: canStepDown(base, quantityStep),
    canIncrement: canStepUp(base, quantityStep),
    setText: setTextState,
    increment: () => accept(stepUp(current(), quantityStep)),
    decrement: () => accept(stepDown(current(), quantityStep)),
    commit,
    onBlur: () => {
      commit();
    },
    holdForAdd: () => {},
    reset: () => accept(quantity),
  };
}
