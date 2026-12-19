import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import PageBody from "./PageBody";

describe("PageBody (FR-066, NFR-037)", () => {
  it("renders h2 headings, paragraphs, lists and links", () => {
    const html = renderToStaticMarkup(
      <PageBody
        blocks={[
          { type: "heading", level: 2, text: "Rokovi" },
          { type: "paragraph", content: ["Vidite ", { text: "Kontakt", href: "/kontakt" }, "."] },
          { type: "list", items: [["8 dana"], ["15 dana"]] },
        ]}
      />,
    );
    expect(html).toContain(">Rokovi</h2>");
    expect(html).toContain('href="/kontakt"');
    expect(html).toContain("<li>8 dana</li><li>15 dana</li>");
  });

  it("gives external links no referrer and no opener, and mail links no rel", () => {
    const html = renderToStaticMarkup(
      <PageBody
        blocks={[
          {
            type: "paragraph",
            content: [{ text: "Poverenik", href: "https://www.poverenik.rs/" }, { text: "Pišite", href: "mailto:info@example.com" }],
          },
        ]}
      />,
    );
    expect(html).toMatch(/<a [^>]*href="https:\/\/www\.poverenik\.rs\/"[^>]*rel="noopener noreferrer"[^>]*>Poverenik<\/a>/);
    expect(html).toMatch(/<a [^>]*href="mailto:info@example.com"[^>]*>Pišite<\/a>/);
    expect(html).not.toMatch(/<a [^>]*href="mailto:[^"]*"[^>]*rel=/);
  });

  it("shows a refused link as plain text and never renders markup from the text", () => {
    const html = renderToStaticMarkup(
      <PageBody
        blocks={[{ type: "paragraph", content: ["<b>x</b> ", { text: "Klik", href: "javascript:alert(1)" }] }]}
      />,
    );
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("<b>");
    expect(html).toContain("&lt;b&gt;x&lt;/b&gt; Klik");
  });
});
