import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { PromoBanner as PromoBannerData } from "@/lib/settings/types";
import PromoBanner from "./PromoBanner";

const banner: PromoBannerData = {
  active: true,
  title: "Zimska akcija",
  text: "Popust na izolaciju do kraja januara.",
  image: { url: "/images/category-insulation.jpg", alt: "Stiropor na paleti", width: 512, height: 512 },
  link: "/akcije",
  endDate: null,
};

describe("PromoBanner (FR-059)", () => {
  it("shows title, text, image and link while a banner is passed", () => {
    const html = renderToStaticMarkup(<PromoBanner banner={banner} />);
    expect(html).toContain("<h2");
    expect(html).toContain("Zimska akcija");
    expect(html).toContain("Popust na izolaciju do kraja januara.");
    expect(html).toContain('alt="Stiropor na paleti"');
    expect(html).toContain('href="/akcije"');
    expect(html).toContain("Pogledajte ponudu");
  });

  it("renders nothing at all without a visible banner (no empty box)", () => {
    expect(renderToStaticMarkup(<PromoBanner banner={null} />)).toBe("");
  });

  it("leaves out the image and an unsafe link", () => {
    const html = renderToStaticMarkup(<PromoBanner banner={{ ...banner, image: null, link: "javascript:alert(1)" }} />);
    expect(html).not.toContain("<img");
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("Pogledajte ponudu");
  });

  it("opens an external http(s) link without passing the opener", () => {
    const html = renderToStaticMarkup(<PromoBanner banner={{ ...banner, link: "https://example.com/akcija" }} />);
    expect(html).toContain('href="https://example.com/akcija"');
    expect(html).toContain('rel="noopener noreferrer"');
  });
});
