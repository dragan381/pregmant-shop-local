import { describe, expect, it } from "vitest";
import { canStepDown, canStepUp, initialQuantity, stepDown, stepSize, stepUp } from "./quantityStepper";

describe("quantity stepper (FR-016)", () => {
  it("uses 1 as the step when the product has none or a non-positive one", () => {
    expect(stepSize(null)).toBe(1);
    expect(stepSize(0)).toBe(1);
    expect(stepSize(-2)).toBe(1);
    expect(stepSize(0.5)).toBe(0.5);
    expect(stepSize(6)).toBe(6);
  });

  it("starts at 1, or at the step when the step is greater than 1", () => {
    expect(initialQuantity(null)).toBe(1);
    expect(initialQuantity(0.5)).toBe(1);
    expect(initialQuantity(1)).toBe(1);
    expect(initialQuantity(6)).toBe(6);
  });

  it("adds and subtracts the step, rounded to 2 decimals", () => {
    expect(stepUp(1, null)).toBe(2);
    expect(stepUp(6, 6)).toBe(12);
    expect(stepUp(0.1, 0.2)).toBe(0.3);
    expect(stepUp(2.5, 0.25)).toBe(2.75);
    expect(stepDown(12, 6)).toBe(6);
    expect(stepDown(2.75, 0.25)).toBe(2.5);
  });

  it("disables − while the value minus the step would be 0 or less", () => {
    expect(canStepDown(1, null)).toBe(false);
    expect(canStepDown(6, 6)).toBe(false);
    expect(canStepDown(2.5, null)).toBe(true);
    // A typed 4 with step 6 is accepted (BR-008), but − would go below zero.
    expect(canStepDown(4, 6)).toBe(false);
    expect(stepDown(4, 6)).toBe(4);
  });

  it("works from a typed value that is not a multiple of the step", () => {
    expect(stepUp(4, 6)).toBe(10);
    expect(stepDown(10, 6)).toBe(4);
  });

  it("never passes the BR-008 maximum", () => {
    expect(canStepUp(99999.99, null)).toBe(false);
    expect(stepUp(99999.99, null)).toBe(99999.99);
    expect(canStepUp(99998.99, null)).toBe(true);
    expect(stepUp(99998.99, null)).toBe(99999.99);
  });
});
