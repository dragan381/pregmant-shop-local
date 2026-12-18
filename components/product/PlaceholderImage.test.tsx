import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import PlaceholderImage from "./PlaceholderImage";

describe("PlaceholderImage (FR-014)", () => {
  it("is an image named after the product, with the category icon", () => {
    const html = renderToStaticMarkup(<PlaceholderImage label="Portland cement 25 kg" icon="cement" />);
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Portland cement 25 kg"');
    expect(html).toContain("lucide-brick-wall");
    expect(html).toContain('aria-hidden="true"');
  });

  it("falls back to a neutral package icon without a category icon", () => {
    expect(renderToStaticMarkup(<PlaceholderImage label="Proizvod" />)).toContain("lucide-package");
  });

  it("is hidden from assistive technology when the label is empty (text next to it names the item)", () => {
    const html = renderToStaticMarkup(<PlaceholderImage label="" icon="tools" />);
    expect(html).not.toContain('role="img"');
    expect(html).not.toContain("aria-label");
    expect(html.startsWith('<div aria-hidden="true"')).toBe(true);
  });
});
