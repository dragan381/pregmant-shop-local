import { describe, expect, it } from "vitest";
import { defaultImageAlt, fillImageAlts, MAX_ALT_LENGTH } from "./imageAlt";

describe("image alt texts (FR-139)", () => {
  const name = "Lepak za pločice CM 11 Ceresit";

  it("uses the full name for the main image and adds the position for the others", () => {
    expect(defaultImageAlt(name, 1)).toBe(name);
    expect(defaultImageAlt(name, 3)).toBe(`${name}, slika 3`);
  });

  it("fills empty, missing and blank alts and keeps filled ones", () => {
    const rows = [{ image: 1, alt: null }, { image: 2 }, { image: 3, alt: "  " }, { image: 4, alt: "Pakovanje sa strane" }];
    expect(fillImageAlts(rows, name)).toEqual([
      { image: 1, alt: name },
      { image: 2, alt: `${name}, slika 2` },
      { image: 3, alt: `${name}, slika 3` },
      { image: 4, alt: "Pakovanje sa strane" },
    ]);
  });

  it("does not change the rows it was given", () => {
    const rows = [{ image: 1, alt: "" }];
    fillImageAlts(rows, name);
    expect(rows[0]?.alt).toBe("");
  });

  it("stays within the field limit and keeps the image number", () => {
    const long = "L".repeat(230);
    expect(defaultImageAlt(long, 1)).toHaveLength(MAX_ALT_LENGTH);
    const second = defaultImageAlt(long, 2);
    expect(second).toHaveLength(MAX_ALT_LENGTH);
    expect(second.endsWith(", slika 2")).toBe(true);
  });
});
