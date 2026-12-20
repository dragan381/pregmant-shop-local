import type { Field, NumberFieldSingleValidation } from "payload";
import { number } from "payload/shared";

/** Admin groups of the navigation, in Serbian (FR-073). */
export const ADMIN_GROUPS = {
  catalog: "Katalog",
  content: "Sadržaj sajta",
  settings: "Podešavanja sajta",
  administration: "Administracija",
} as const;

/**
 * FR-116: records created by `seed placeholder` carry this flag so `seed reset` can remove them.
 * Hidden from everyone in the admin (FR-080).
 */
export const isTestDataField: Field = {
  name: "isTestData",
  type: "checkbox",
  label: "Test podatak",
  defaultValue: false,
  index: true,
  admin: { hidden: true },
};

/**
 * A custom `validate` replaces Payload's default validator, so these run the default first and keep
 * `required`, `min` and `max` enforced (review MAJOR 2), then add the rule of their own.
 */
const withNumberDefaults =
  (rule: (value: number | null | undefined) => true | string): NumberFieldSingleValidation =>
  async (value, options) => {
    const base = await number(value, options);
    return base === true ? rule(value) : base;
  };

/** Whole RSD (BR-001): Payload number fields accept decimals, so integers are checked here. */
export function wholeRsd(value: number | null | undefined): true | string {
  if (value === null || value === undefined) return true;
  return Number.isInteger(value) ? true : "Upišite ceo iznos u dinarima, bez decimala.";
}

/** Quantities have at most 2 decimals (BR-008). */
export function twoDecimals(value: number | null | undefined): true | string {
  if (value === null || value === undefined) return true;
  // Compared with a tolerance: 2.55 * 100 is 254.99999999999997 in floating point.
  const hundredths = value * 100;
  return Math.abs(hundredths - Math.round(hundredths)) < 1e-6 ? true : "Upišite broj sa najviše dve decimale.";
}

/** Price fields: Payload's number rules plus whole RSD. */
export const validateWholeRsd = withNumberDefaults(wholeRsd);

/** Quantity fields: Payload's number rules plus at most 2 decimals. */
export const validateTwoDecimals = withNumberDefaults(twoDecimals);
