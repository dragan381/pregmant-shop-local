import { MAX_QUANTITY, toHundredths } from "@/lib/catalog/format";

/**
 * FR-016 stepper rules, pure so that card, product page and cart rows share them. All maths runs
 * on whole hundredths, so 0,1 + 0,2 is exactly 0,3. The step only drives "+" and "−"; a typed
 * quantity is never checked against it (BR-008).
 */

/** The increment: the product's quantity step, or 1 when there is none. */
export function stepSize(quantityStep: number | null): number {
  return quantityStep !== null && toHundredths(quantityStep) > 0 ? toHundredths(quantityStep) / 100 : 1;
}

/** The field starts at 1, or at the step when the step is greater than 1. */
export function initialQuantity(quantityStep: number | null): number {
  const step = stepSize(quantityStep);
  return step > 1 ? step : 1;
}

/** "−" is disabled while the value minus the step would be 0 or less. */
export function canStepDown(value: number, quantityStep: number | null): boolean {
  return toHundredths(value) - toHundredths(stepSize(quantityStep)) > 0;
}

/** "+" is disabled when the result would pass the BR-008 maximum. */
export function canStepUp(value: number, quantityStep: number | null): boolean {
  return toHundredths(value) + toHundredths(stepSize(quantityStep)) <= toHundredths(MAX_QUANTITY);
}

/** value + step, rounded to 2 decimals; the value itself when "+" is not allowed. */
export function stepUp(value: number, quantityStep: number | null): number {
  if (!canStepUp(value, quantityStep)) return value;
  return (toHundredths(value) + toHundredths(stepSize(quantityStep))) / 100;
}

/** value − step, rounded to 2 decimals; the value itself when "−" is not allowed. */
export function stepDown(value: number, quantityStep: number | null): number {
  if (!canStepDown(value, quantityStep)) return value;
  return (toHundredths(value) - toHundredths(stepSize(quantityStep))) / 100;
}
