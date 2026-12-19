import { describe, expect, it } from "vitest";
import { TRUST_BAR_MAX_ITEMS, TRUST_BAR_MAX_LENGTH, TRUST_BAR_MIN_ITEMS, telHref } from "@/lib/settings/contact";
import { mapEmbedSrc } from "@/lib/settings/map";
import { placeholderSettings } from "./settings";

describe("placeholder settings", () => {
  it("has a full trust bar within the FR-058 limits", () => {
    const items = placeholderSettings.trustBar;
    expect(items.length).toBeGreaterThanOrEqual(TRUST_BAR_MIN_ITEMS);
    expect(items.length).toBeLessThanOrEqual(TRUST_BAR_MAX_ITEMS);
    for (const item of items) expect(item.length).toBeLessThanOrEqual(TRUST_BAR_MAX_LENGTH);
  });

  it("marks every business detail as placeholder (BR-014)", () => {
    const { companyName, seatAddress, shopAddress, companyRegNo, pib, workingHours, trustBar } = placeholderSettings;
    for (const value of [companyName, seatAddress, shopAddress, companyRegNo, pib, workingHours, ...trustBar]) {
      expect(value).toContain("[PLACEHOLDER");
    }
  });

  it("has a callable phone number", () => {
    expect(telHref(placeholderSettings.phone)).toMatch(/^tel:\+\d+$/);
  });

  it("has a map embed that passes the allow-list and is visibly a placeholder (FR-068)", () => {
    expect(mapEmbedSrc(placeholderSettings.mapEmbedUrl)).toContain("PLACEHOLDER");
  });
});
