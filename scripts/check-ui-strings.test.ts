import { describe, expect, it } from "vitest";
import { findUiStringProblems } from "./check-ui-strings";

const words = (source: string, allStrings = false) =>
  findUiStringProblems(source, "x.tsx", allStrings).map((finding) => finding.word);

describe("findUiStringProblems (NFR-020)", () => {
  it("flags English JSX text and UI attributes", () => {
    expect(words(`const a = <button aria-label="Close">Add to cart</button>;`)).toEqual(["close", "add", "cart"]);
    expect(words(`const a = <input placeholder={"Search"} />;`)).toEqual(["search"]);
    expect(words(`const a = <p>{"Loading"}</p>;`)).toEqual(["loading"]);
  });

  it("follows ?:, ??, || and && to the place the text is shown", () => {
    expect(words(`const a = <p>{open ? "Close" : "Open"}</p>;`)).toEqual(["close", "open"]);
    expect(words(`const a = <button aria-label={x ? "Close menu" : "Meni"} />;`)).toEqual(["close", "menu"]);
    expect(words(`const a = <p>{name ?? "Unknown product"}</p>;`)).toEqual(["product"]);
    expect(words(`const a = <p>{(ok && "Success") || "Greška"}</p>;`)).toEqual(["success"]);
    expect(words(`const a = <p className={open ? "menu" : "close"}>x</p>;`)).toEqual([]);
  });

  it("flags text props of our own components, not their code props", () => {
    expect(words(`const a = <EmptyState heading="No products found" />;`)).toEqual(["products", "found"]);
    expect(words(`const a = <Sheet side="left" variant="ghost" type="search" data-testid="cart" />;`)).toEqual([]);
    expect(words(`const a = <input type="search" name="q" />;`)).toEqual([]);
  });

  it("flags toast arguments and UI object properties", () => {
    expect(words(`toast.error("Order failed");`)).toEqual(["order"]);
    expect(words(`toast("Dodato", { description: "Your cart" });`)).toEqual(["your", "cart"]);
  });

  it("flags any word starting with korp, in any string", () => {
    expect(words(`const a = <p>Dodato u korpu</p>;`)).toEqual(["korpu"]);
    expect(words(`const key = "korpa-v1";`)).toEqual(["korpa"]);
    expect(words("const t = `Vaša Korpa ${n}`;")).toEqual(["korpa"]);
  });

  it("ignores code: class names, imports, directives, identifiers and comments", () => {
    const source = [
      `"use client";`,
      `import Next from "next/link";`,
      `// the old korpa drawer`,
      `const close = () => null;`,
      `const a = <div className="flex items-center" data-state="open">Zahtev</div>;`,
    ].join("\n");
    expect(words(source)).toEqual([]);
  });

  it("checks every string in message and placeholder files", () => {
    expect(words(`export const x = "Please wait";`, true)).toEqual(["please"]);
    expect(words(`export const x = "Molimo sačekajte";`, true)).toEqual([]);
  });

  it("skips file paths and Error messages in those files, but still finds korp there", () => {
    expect(words(`const img = "/images/category-cement.jpg";`, true)).toEqual([]);
    expect(words("throw new Error(`Unknown category: ${slug}`);", true)).toEqual([]);
    expect(words(`throw new Error("korpa");`, true)).toEqual(["korpa"]);
  });

  it("reports the line of the text", () => {
    expect(findUiStringProblems(`const a = 1;\nconst b = <p>Submit</p>;`, "x.tsx", false)[0].line).toBe(2);
  });
});
