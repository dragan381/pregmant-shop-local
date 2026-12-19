import { describe, expect, it } from "vitest";
import { isExternalHref, safePageHref } from "./links";

describe("safePageHref (NFR-037)", () => {
  it("keeps site paths, http(s), mailto and tel links", () => {
    expect(safePageHref("/reklamacije")).toBe("/reklamacije");
    expect(safePageHref("https://www.poverenik.rs/")).toBe("https://www.poverenik.rs/");
    expect(safePageHref("mailto:info@example.com")).toBe("mailto:info@example.com");
    expect(safePageHref("MAILTO:info@example.com")).toBe("mailto:info@example.com");
    expect(safePageHref("tel:+381110000000")).toBe("tel:+381110000000");
  });

  it("refuses scripts, protocol-relative links and injected characters", () => {
    for (const bad of [
      "javascript:alert(1)",
      "data:text/html,x",
      "//evil.example",
      "/\\evil.example",
      "/\t/evil.example",
      "mailto:a@b.rs\r\nBcc:x@y.rs",
      'mailto:a@b.rs"onclick',
      "tel:",
      "vbscript:x",
    ]) {
      expect(safePageHref(bad), bad).toBeNull();
    }
  });
});

describe("isExternalHref", () => {
  it("is true only for http(s) addresses", () => {
    expect(isExternalHref("https://www.poverenik.rs/")).toBe(true);
    expect(isExternalHref("/kontakt")).toBe(false);
    expect(isExternalHref("mailto:a@b.rs")).toBe(false);
  });
});
