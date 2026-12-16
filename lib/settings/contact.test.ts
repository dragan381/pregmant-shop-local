import { describe, expect, it } from "vitest";
import { telHref, visibleTrustItems } from "./contact";

describe("telHref", () => {
  it("keeps the leading plus and the digits only", () => {
    expect(telHref("+381 11 000 0000")).toBe("tel:+381110000000");
    expect(telHref("011/000-00-00")).toBe("tel:0110000000");
  });

  it('drops the trunk "(0)" after the country code', () => {
    expect(telHref("+381 (0)11 123 4567")).toBe("tel:+381111234567");
    expect(telHref("+381 ( 0 ) 64 000 0000")).toBe("tel:+381640000000");
  });

  it("returns null when there is no number to call", () => {
    expect(telHref("")).toBeNull();
    expect(telHref("  [PLACEHOLDER] ")).toBeNull();
  });
});

describe("visibleTrustItems (FR-058)", () => {
  it("shows 3 or 4 items", () => {
    expect(visibleTrustItems(["a", "b", "c"])).toEqual(["a", "b", "c"]);
    expect(visibleTrustItems(["a", "b", "c", "d"])).toEqual(["a", "b", "c", "d"]);
  });

  it("hides the bar while fewer than 3 items are set, blanks not counted", () => {
    expect(visibleTrustItems([])).toEqual([]);
    expect(visibleTrustItems(["a", "b"])).toEqual([]);
    expect(visibleTrustItems(["a", " ", "b", ""])).toEqual([]);
  });

  it("shows at most 4 items and trims them", () => {
    expect(visibleTrustItems([" a ", "b", "c", "d", "e"])).toEqual(["a", "b", "c", "d"]);
  });
});
