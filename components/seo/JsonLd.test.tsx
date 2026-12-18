import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import JsonLd from "./JsonLd";

describe("JsonLd (NFR-037)", () => {
  it("emits one ld+json script whose text cannot close the tag and parses back to the input", () => {
    const data = { "@type": "Product", name: "</script><script>alert(1)</script>" };
    const html = renderToStaticMarkup(<JsonLd data={data} />);
    expect(html.startsWith('<script type="application/ld+json">')).toBe(true);
    expect(html.match(/<\/script>/g)).toHaveLength(1);
    expect(html.match(/<script/g)).toHaveLength(1);
    const body = html.slice(html.indexOf(">") + 1, html.lastIndexOf("</script>"));
    expect(body).toContain("\\u003c/script>");
    expect(JSON.parse(body)).toEqual(data);
  });
});
