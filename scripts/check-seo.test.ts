import { describe, expect, it } from "vitest";
import { analyseHtml, crawlablePath, findSeoProblems, type PageReport } from "./check-seo";

const ORIGIN = "http://localhost:3000";

const page = (overrides: Partial<PageReport> = {}): PageReport => ({
  path: "/",
  status: 200,
  lang: "sr-Latn",
  title: "PREGMAT",
  description: "Opis",
  h1Count: 1,
  noindex: false,
  links: [],
  ...overrides,
});

describe("analyseHtml", () => {
  it("reads lang, title, description, h1 count, robots and links", () => {
    const html = `<!DOCTYPE html><html lang="sr-Latn" class="x"><head>
      <title>Kontakt &amp; adresa | PREGMAT</title>
      <meta name="description" content="Adresa &quot;prodavnice&quot;"/>
      <meta name="robots" content="noindex, follow"/></head>
      <body><h1 class="t">Kontakt</h1><a href="/dostava">D</a><a class="x" href='/kategorije/a?strana=2&amp;x=1'>K</a>
      <svg><title>Ikona</title></svg></body></html>`;
    expect(analyseHtml(html)).toEqual({
      lang: "sr-Latn",
      title: "Kontakt & adresa | PREGMAT",
      description: 'Adresa "prodavnice"',
      h1Count: 1,
      noindex: true,
      links: ["/dostava", "/kategorije/a?strana=2&x=1"],
    });
  });

  it("ignores h1 and title text inside scripts (the RSC payload) and svg", () => {
    const html = `<html lang="sr-Latn"><body><svg><title>x</title></svg><script>self.__next_f.push("<h1>x</h1><title>y</title>")</script></body></html>`;
    const facts = analyseHtml(html);
    expect(facts.h1Count).toBe(0);
    expect(facts.title).toBeNull();
    expect(facts.description).toBeNull();
    expect(facts.noindex).toBe(false);
  });
});

describe("crawlablePath", () => {
  it("follows internal pages and keeps only ?strana", () => {
    expect(crawlablePath("/kontakt", ORIGIN)).toBe("/kontakt");
    expect(crawlablePath(`${ORIGIN}/kategorije/izolacija?strana=2`, ORIGIN)).toBe("/kategorije/izolacija?strana=2");
    expect(crawlablePath("/proizvodi/x#opis", ORIGIN)).toBe("/proizvodi/x");
  });

  it("does not follow other origins, files, technical routes or filtered lists", () => {
    for (const href of [
      "https://www.poverenik.rs/",
      "tel:+381110000000",
      "mailto:info@example.com",
      "/images/cement.jpg",
      "/_next/static/x.js",
      "/zahtev/provera?ids=1",
      "/kategorije/izolacija?sort=cena-rastuce",
      "/kategorije/izolacija?strana=2&dostupno=1",
    ]) {
      expect(crawlablePath(href, ORIGIN), href).toBeNull();
    }
  });
});

describe("findSeoProblems (FR-100, FR-103)", () => {
  it("passes good pages", () => {
    expect(findSeoProblems([page(), page({ path: "/kontakt", title: "Kontakt | PREGMAT" })])).toEqual([]);
  });

  it("reports a missing title or description, a wrong h1 count, a wrong lang and a broken link", () => {
    const problems = findSeoProblems([
      page({ path: "/a", title: null }),
      page({ path: "/b", title: "B", description: " " }),
      page({ path: "/c", title: "C", h1Count: 2 }),
      page({ path: "/d", title: "D", lang: "en" }),
      page({ path: "/e", status: 404 }),
    ]);
    expect(problems).toEqual([
      "/a: no <title> (FR-100)",
      "/b: no meta description (FR-100)",
      "/c: 2 h1 elements, expected 1 (FR-100)",
      '/d: <html lang="en">, expected "sr-Latn" (FR-103)',
      "/e: HTTP 404 (broken link or seed)",
    ]);
  });

  it("requires unique titles among indexable pages only", () => {
    expect(findSeoProblems([page({ path: "/x" }), page({ path: "/y" })])).toEqual([
      'title "PREGMAT" is used by 2 indexable pages: /x, /y',
    ]);
    expect(findSeoProblems([page({ path: "/x" }), page({ path: "/pretraga?q=a", noindex: true })])).toEqual([]);
  });
});
