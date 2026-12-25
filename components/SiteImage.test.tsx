// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ImageOptimizationProvider } from "@/context/ImageOptimizationContext";
import SiteImage from "./SiteImage";

// Phase 7b decision A: behind the pre-launch protection the browser loads the file itself.

afterEach(cleanup);

function renderImage(unoptimized?: boolean) {
  const image = <SiteImage src="/images/category-cement.jpg" alt="Cement" width={480} height={320} />;
  render(unoptimized === undefined ? image : <ImageOptimizationProvider unoptimized={unoptimized}>{image}</ImageOptimizationProvider>);
  return screen.getByRole("img", { name: "Cement" });
}

describe("SiteImage", () => {
  it("uses Next's optimizer on an open site", () => {
    expect(renderImage(false).getAttribute("src")).toMatch(/^\/_next\/image\?url=%2Fimages%2Fcategory-cement\.jpg/);
  });

  it("uses the optimizer without a provider (tests, isolated components)", () => {
    expect(renderImage().getAttribute("src")).toMatch(/^\/_next\/image\?/);
  });

  it("points at the file itself while the pre-launch protection is on", () => {
    const img = renderImage(true);
    expect(img.getAttribute("src")).toBe("/images/category-cement.jpg");
    expect(img.getAttribute("srcset")).toBeNull();
  });
});
