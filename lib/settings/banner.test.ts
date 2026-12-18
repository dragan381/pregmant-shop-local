import { describe, expect, it } from "vitest";
import { isBannerVisible, safeBannerHref } from "./banner";
import type { PromoBanner } from "./types";

const banner = (overrides: Partial<PromoBanner> = {}): PromoBanner => ({
  active: true,
  title: "Zimska akcija",
  text: "Popust na izolaciju.",
  image: null,
  link: "/akcije",
  endDate: null,
  ...overrides,
});

// 18 December 2026, 12:00 in Belgrade (UTC+1 in winter).
const NOW = new Date("2026-12-18T11:00:00Z");

describe("isBannerVisible (BR-010, FR-059, US-010)", () => {
  it("hides a banner whose end date was yesterday", () => {
    expect(isBannerVisible(banner({ endDate: "2026-12-17" }), NOW)).toBe(false);
  });

  it("shows a banner that ends today", () => {
    expect(isBannerVisible(banner({ endDate: "2026-12-18" }), NOW)).toBe(true);
  });

  it("shows an active banner without an end date", () => {
    expect(isBannerVisible(banner({ endDate: null }), NOW)).toBe(true);
  });

  it("hides an inactive banner, even with a future end date", () => {
    expect(isBannerVisible(banner({ active: false, endDate: "2027-01-31" }), NOW)).toBe(false);
  });

  it("hides no banner at all and a banner without a title", () => {
    expect(isBannerVisible(null, NOW)).toBe(false);
    expect(isBannerVisible(banner({ title: "   " }), NOW)).toBe(false);
  });

  it("takes the date in Belgrade: 23:30 UTC on 31 December is already 1 January there", () => {
    const newYearInBelgrade = new Date("2026-12-31T23:30:00Z");
    expect(isBannerVisible(banner({ endDate: "2026-12-31" }), newYearInBelgrade)).toBe(false);
    expect(isBannerVisible(banner({ endDate: "2027-01-01" }), newYearInBelgrade)).toBe(true);
  });
});

describe("safeBannerHref (NFR-037)", () => {
  it("keeps site paths and http(s) addresses", () => {
    expect(safeBannerHref(" /akcije ")).toBe("/akcije");
    expect(safeBannerHref("https://example.com/akcija")).toBe("https://example.com/akcija");
    expect(safeBannerHref("http://example.com")).toBe("http://example.com/");
  });

  it("drops script, data and protocol-relative links, and empty text", () => {
    expect(safeBannerHref("javascript:alert(1)")).toBeNull();
    expect(safeBannerHref("JaVaScRiPt:alert(1)")).toBeNull();
    expect(safeBannerHref("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(safeBannerHref("//evil.example")).toBeNull();
    expect(safeBannerHref("/\\evil.example")).toBeNull();
    expect(safeBannerHref("")).toBeNull();
    expect(safeBannerHref("akcije")).toBeNull();
  });

  it("drops links with tabs, newlines or spaces inside, which browsers would turn into //host", () => {
    expect(safeBannerHref("/\t/evil.example")).toBeNull();
    expect(safeBannerHref("/\n\\evil.example")).toBeNull();
    expect(safeBannerHref("/akcije zima")).toBeNull();
    expect(safeBannerHref("https://example.com/a\tb")).toBeNull();
  });
});
