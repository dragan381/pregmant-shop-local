import { describe, expect, it } from "vitest";
import { normalisePhone } from "./phone";

describe("normalisePhone (FR-043, US-006 phone formats)", () => {
  it.each([
    ["021/123-456", "+38121123456"],
    ["+381 64 123 4567", "+381641234567"],
    ["00381641234567", "+381641234567"],
    ["064 123 4567", "+381641234567"],
    ["064.123.45.67", "+381641234567"],
    ["011 000 0000", "+381110000000"],
  ])("%s → %s", (input, expected) => {
    expect(normalisePhone(input)).toBe(expected);
  });

  it.each([
    ["", "empty"],
    ["0641234", "0 + 6 digits (too short)"],
    ["06412345678901", "0 + 13 digits (too long)"],
    ["+381 064 123 4567", "+381 followed by a leading 0"],
    ["641234567", "no 0 and no prefix"],
    ["064 123 456a", "a letter"],
    ["+386 64 123 456", "another country code"],
    ["064\r\n1234567", "a line break"],
  ])("rejects %j (%s)", (input) => {
    expect(normalisePhone(input)).toBeNull();
  });
});
