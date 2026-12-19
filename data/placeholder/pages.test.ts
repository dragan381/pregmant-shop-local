import { describe, expect, it } from "vitest";
import { safePageHref } from "@/lib/pages/links";
import { INFO_PAGE_SLUGS, type InlineContent, type PageBlock } from "@/lib/pages/types";
import { placeholderPages } from "./pages";

function blockText(block: PageBlock): string {
  const inline = (content: InlineContent[]) => content.map((c) => (typeof c === "string" ? c : c.text)).join("");
  if (block.type === "heading") return block.text;
  if (block.type === "paragraph") return inline(block.content);
  return block.items.map(inline).join("\n");
}

const pageText = (slug: (typeof INFO_PAGE_SLUGS)[number]) => placeholderPages[slug].body.map(blockText).join("\n");

function links(block: PageBlock): string[] {
  const of = (content: InlineContent[]) => content.flatMap((c) => (typeof c === "string" ? [] : [c.href]));
  if (block.type === "paragraph") return of(block.content);
  if (block.type === "list") return block.items.flatMap(of);
  return [];
}

describe("placeholder info pages (FR-066 to FR-071, FR-129)", () => {
  it("has one page per fixed slug, with unique titles and descriptions of at most 160 characters", () => {
    expect(Object.keys(placeholderPages).sort()).toEqual([...INFO_PAGE_SLUGS].sort());
    const titles = INFO_PAGE_SLUGS.map((slug) => placeholderPages[slug].title);
    expect(new Set(titles).size).toBe(titles.length);
    for (const slug of INFO_PAGE_SLUGS) {
      const page = placeholderPages[slug];
      expect(page.slug).toBe(slug);
      expect(page.description.length, slug).toBeGreaterThan(50);
      expect(page.description.length, slug).toBeLessThanOrEqual(160);
    }
  });

  it("starts every page with a placeholder mark (BR-014); legal pages await approval (Q-16)", () => {
    for (const slug of INFO_PAGE_SLUGS) expect(blockText(placeholderPages[slug].body[0]), slug).toContain("[PLACEHOLDER");
    for (const slug of ["dostava", "reklamacije", "uslovi-kupovine", "privatnost"] as const) {
      expect(blockText(placeholderPages[slug].body[0])).toBe("[PLACEHOLDER: tekst za odobrenje klijenta]");
    }
  });

  it("uses only h2 headings, so each page keeps one h1", () => {
    for (const slug of INFO_PAGE_SLUGS) {
      for (const block of placeholderPages[slug].body) if (block.type === "heading") expect(block.level).toBe(2);
    }
  });

  it("links only to allowed targets", () => {
    for (const slug of INFO_PAGE_SLUGS) {
      for (const href of placeholderPages[slug].body.flatMap(links)) expect(safePageHref(href), href).toBe(href);
    }
  });

  it("/dostava: area, pickup, 'po dogovoru' and agreement by phone (FR-129)", () => {
    const text = pageText("dostava");
    expect(text).toContain("Područje isporuke");
    expect(text).toContain("Preuzimanje u prodavnici");
    expect(text).toContain("po dogovoru");
    expect(text).toContain("Isporuka i njena cena se dogovaraju telefonom za svaku porudžbinu.");
  });

  it("/reklamacije: where and how, 8-day reply and 15-day resolution (FR-069)", () => {
    const text = pageText("reklamacije");
    expect(text).toContain("Gde i kako se podnosi reklamacija");
    expect(text).toContain("8 dana");
    expect(text).toContain("15 dana");
  });

  it("/uslovi-kupovine: the FR-070 topics", () => {
    const text = pageText("uslovi-kupovine");
    for (const phrase of [
      "Kako se šalje zahtev",
      "neobavezujući",
      "telefonom ili emailom dogovore o ceni, količini i isporuci",
      "sadrže PDV",
      "Plaćanje pouzećem ili uplatom na račun.",
      "Isporuka",
      "14 dana",
      "Izuzeci od prava na odustanak",
      "vansudskog rešavanja",
    ]) {
      expect(text).toContain(phrase);
    }
  });

  it("/privatnost: the FR-071 topics, 12-month retention (FR-145) and the Poverenik", () => {
    const text = pageText("privatnost");
    for (const phrase of [
      "Rukovalac",
      "Svrha i pravni osnov",
      "Kome dostavljamo podatke",
      "hosting",
      "baza podataka",
      "emailom",
      "12 meseci",
      "Vaša prava",
      "Povereniku",
    ]) {
      expect(text).toContain(phrase);
    }
    expect(text).not.toMatch(/telegram/i);
  });
});
