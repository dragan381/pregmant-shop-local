import { describe, expect, it } from "vitest";
import { invalidQuantity } from "@/lib/messages/sr";
import { lineTotal } from "@/lib/cart/priceLines";
import {
  formatPrice,
  formatQuantity,
  formatQuantityNumber,
  isValidQuantity,
  MAX_QUANTITY,
  parseQuantity,
  toHundredths,
} from "./format";

describe("formatPrice (BR-018)", () => {
  it.each([
    [0, "0 RSD"],
    [6, "6 RSD"],
    [850, "850 RSD"],
    [1200, "1.200 RSD"],
    [3128, "3.128 RSD"],
    [12000, "12.000 RSD"],
    [1234567, "1.234.567 RSD"],
  ])("%i → %s", (value, expected) => {
    expect(formatPrice(value)).toBe(expected);
  });

  it("keeps the sign of a negative amount", () => {
    expect(formatPrice(-1200)).toBe("-1.200 RSD");
  });
});

describe("formatQuantity (BR-021)", () => {
  it.each([
    [2.5, "m²", "2,5 m²"],
    [1200, "kom", "1200 kom"],
    [0.75, "l", "0,75 l"],
    [10, "kom", "10 kom"],
    [99999.99, "kg", "99999,99 kg"],
    [1.1, "m", "1,1 m"],
  ])("%d %s → %s", (quantity, unit, expected) => {
    expect(formatQuantity(quantity, unit)).toBe(expected);
  });

  it("drops trailing zeros and float noise", () => {
    expect(formatQuantityNumber(2.5)).toBe("2,5");
    expect(formatQuantityNumber(0.1 + 0.2)).toBe("0,3");
  });
});

describe("parseQuantity (BR-008, US-003)", () => {
  it.each([
    ["2,5", 2.5],
    ["2.5", 2.5],
    ["1200", 1200],
    ["0,75", 0.75],
    [" 10 ", 10],
    ["99999,99", 99999.99],
    ["0,01", 0.01],
    ["007", 7],
  ])("accepts %s", (input, expected) => {
    expect(parseQuantity(input)).toEqual({ ok: true, value: expected });
  });

  it.each(["1.200", "1,234", "0", "0,00", "", "  ", "abc", "-1", "2,", ",5", "1 200", "100000", "1e3", "+5", "2,5,0"])(
    "rejects %j with the BR-008 message",
    (input) => {
      expect(parseQuantity(input)).toEqual({ ok: false, message: invalidQuantity });
    },
  );

  it("uses the exact Serbian message", () => {
    expect(invalidQuantity).toBe("Unesite količinu veću od 0, sa najviše 2 decimale (npr. 2,5 ili 1200).");
  });
});

describe("isValidQuantity and hundredths", () => {
  it("accepts BR-008 numbers only", () => {
    expect(isValidQuantity(2.5)).toBe(true);
    expect(isValidQuantity(MAX_QUANTITY)).toBe(true);
    expect(isValidQuantity(0)).toBe(false);
    expect(isValidQuantity(-1)).toBe(false);
    expect(isValidQuantity(100000)).toBe(false);
    expect(isValidQuantity(1.234)).toBe(false);
    expect(isValidQuantity(Number.NaN)).toBe(false);
    expect(isValidQuantity(Number.POSITIVE_INFINITY)).toBe(false);
  });

  it("converts to whole hundredths", () => {
    expect(toHundredths(2.5)).toBe(250);
    expect(toHundredths(0.29)).toBe(29);
    expect(toHundredths(1.005)).toBe(100); // 1.005 is 1.00499… in floating point
  });

  it("prices 1251 RSD × 2,5 as 3.128 RSD (US-003)", () => {
    expect(formatPrice(lineTotal(1251, 2.5))).toBe("3.128 RSD");
  });
});
