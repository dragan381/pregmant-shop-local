import { describe, expect, it } from "vitest";
import { mapEmbedSrc, openInMapsHref } from "./map";

describe("openInMapsHref (FR-068)", () => {
  it("uses a Google Maps share link as given", () => {
    expect(openInMapsHref("https://maps.app.goo.gl/AbC123", "Adresa 1")).toBe("https://maps.app.goo.gl/AbC123");
    expect(openInMapsHref(" https://www.google.com/maps/place/X ", "")).toBe("https://www.google.com/maps/place/X");
    expect(openInMapsHref("https://www.google.rs/maps/@44.8,20.4,15z", "")).toBe("https://www.google.rs/maps/@44.8,20.4,15z");
    expect(openInMapsHref("https://goo.gl/maps/xyz", "")).toBe("https://goo.gl/maps/xyz");
  });

  it("falls back to an official Maps search for the shop address", () => {
    expect(openInMapsHref("", "Industrijska 5, Beograd")).toBe(
      "https://www.google.com/maps/search/?api=1&query=Industrijska+5%2C+Beograd",
    );
  });

  it("ignores links that are not https Google Maps links", () => {
    for (const bad of [
      "javascript:alert(1)",
      "http://maps.app.goo.gl/x",
      "https://evil.example/maps",
      "https://www.google.com/search?q=x",
      "https://google.com.evil.example/maps",
      "https://goo.gl/other",
      "https://maps.app.goo.gl/\tx",
    ]) {
      expect(openInMapsHref(bad, "Adresa 1"), bad).toBe("https://www.google.com/maps/search/?api=1&query=Adresa+1");
    }
  });

  it("returns null with neither a link nor an address", () => {
    expect(openInMapsHref("", "  ")).toBeNull();
  });
});

describe("mapEmbedSrc (FR-068, NFR-013)", () => {
  const SRC = "https://www.google.com/maps/embed?pb=!1m18!1m12";

  it("accepts the embed address alone", () => {
    expect(mapEmbedSrc(SRC)).toBe(SRC);
  });

  it("takes the address out of Google's iframe code and decodes &amp;", () => {
    const iframe = `<iframe src="${SRC}&amp;hl=sr" width="600" height="450" style="border:0;" allowfullscreen="" loading="lazy"></iframe>`;
    expect(mapEmbedSrc(iframe)).toBe(`${SRC}&hl=sr`);
    expect(mapEmbedSrc(`<IFRAME width='600' src='${SRC}'></IFRAME>`)).toBe(SRC);
  });

  it("refuses every other address", () => {
    for (const bad of [
      "",
      "https://www.google.com/maps/embed",
      "http://www.google.com/maps/embed?pb=1",
      "https://maps.google.com/maps/embed?pb=1",
      "https://www.google.com/maps/place/X",
      "https://evil.example/maps/embed?pb=1",
      "https://www.google.com.evil.example/maps/embed?pb=1",
      "javascript:alert(1)",
      '<iframe src="https://evil.example/?x=https://www.google.com/maps/embed?pb=1"></iframe>',
      "<iframe></iframe>",
      `${SRC} x`,
    ]) {
      expect(mapEmbedSrc(bad), bad).toBeNull();
    }
  });
});
