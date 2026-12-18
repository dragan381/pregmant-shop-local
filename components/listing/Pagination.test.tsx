import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Pagination, { pageWindow } from "./Pagination";

describe("pageWindow", () => {
  it("lists every page when there are few", () => {
    expect(pageWindow(1, 2)).toEqual([1, 2]);
    expect(pageWindow(2, 3)).toEqual([1, 2, 3]);
  });

  it("shows first, last and the neighbours of the current page, with gaps", () => {
    expect(pageWindow(1, 10)).toEqual([1, 2, null, 10]);
    expect(pageWindow(5, 10)).toEqual([1, null, 4, 5, 6, null, 10]);
    expect(pageWindow(10, 10)).toEqual([1, null, 9, 10]);
    expect(pageWindow(3, 10)).toEqual([1, 2, 3, 4, null, 10]);
  });
});

describe("Pagination (FR-002, FR-003)", () => {
  const hrefFor = (page: number) => (page === 1 ? "/kategorije/izolacija" : `/kategorije/izolacija?strana=${page}`);

  it("renders nothing for a single page", () => {
    expect(renderToStaticMarkup(<Pagination page={1} pageCount={1} hrefFor={hrefFor} />)).toBe("");
  });

  it("links pages with ?strana=N and marks the current one", () => {
    const html = renderToStaticMarkup(<Pagination page={1} pageCount={2} hrefFor={hrefFor} />);
    expect(html).toContain('href="/kategorije/izolacija?strana=2"');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain("Sledeća");
    expect(html).not.toContain("Prethodna");
  });
});
