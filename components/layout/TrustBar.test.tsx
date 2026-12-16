import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import TrustBar from "./TrustBar";

describe("TrustBar (FR-058)", () => {
  it("shows 4 items", () => {
    const html = renderToStaticMarkup(<TrustBar items={["Jedan", "Dva", "Tri", "Četiri"]} />);
    expect(html.match(/<li/g)).toHaveLength(4);
    expect(html).toContain("Četiri");
  });

  it("renders nothing while only 2 items are set", () => {
    expect(renderToStaticMarkup(<TrustBar items={["Jedan", "Dva"]} />)).toBe("");
  });
});
