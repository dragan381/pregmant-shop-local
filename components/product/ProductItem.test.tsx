// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CartProvider } from "@/context/CartContext";
import { makeProduct } from "@/tests/factories";
import type { CatalogProduct } from "@/lib/catalog/types";
import ProductItem from "./ProductItem";

const PHONE = "+381 11 000 0000";

function renderItem(product: CatalogProduct) {
  render(
    <CartProvider>
      <ProductItem product={product} icon="cement" phone={PHONE} />
    </CartProvider>,
  );
  return screen.getByRole("article");
}

afterEach(cleanup);

describe("ProductItem (FR-013 to FR-017, FR-020, FR-026)", () => {
  const cement = makeProduct({
    sku: "CEM-001",
    slug: "portland-cement-25-kg",
    name: "Portland cement 25 kg",
    brand: "Titan",
    unit: "kom",
    packaging: "vreća 25 kg",
    packageQty: 25,
    packageQtyUnit: "kg",
    price: 850,
    images: [{ url: "/images/category-cement.jpg", alt: "", width: 800, height: 600 }],
  });

  it("shows name, brand, šifra, packaging, price per unit and the unit price", () => {
    const item = renderItem(cement);
    expect(within(item).getByRole("heading", { name: "Portland cement 25 kg" })).toBeTruthy();
    expect(item.textContent).toContain("Titan · ");
    expect(item.textContent).toContain("Šifra: CEM-001");
    expect(item.textContent).toContain("vreća 25 kg");
    expect(item.textContent).toContain("850 RSD / kom");
    expect(item.textContent).toContain("34 RSD / kg");
  });

  it("shows \"cena sa PDV-om\" next to the price (FR-022)", () => {
    const item = renderItem(cement);
    const price = within(item).getByText("850 RSD").closest("p");
    expect(price?.textContent).toContain("cena sa PDV-om");
  });

  it("links the name and the image to the product page; only the name is in the tab order", () => {
    const item = renderItem(cement);
    const nameLink = within(item).getByRole("link", { name: "Portland cement 25 kg" });
    expect(nameLink.getAttribute("href")).toBe("/proizvodi/portland-cement-25-kg");
    const allLinks = item.querySelectorAll("a[href='/proizvodi/portland-cement-25-kg']");
    expect(allLinks).toHaveLength(2);
    expect(allLinks[0].getAttribute("tabindex")).toBe("-1");
    // The empty alt falls back to the full name (FR-139).
    expect(item.querySelector("img")?.getAttribute("alt")).toBe("Portland cement 25 kg Titan");
  });

  it("shows no badge and a stepper with 'Dodaj u zahtev' for an ordinary product", () => {
    const item = renderItem(cement);
    expect(item.textContent).not.toContain("Akcija");
    expect(item.textContent).not.toContain("Nema na stanju");
    expect(within(item).getByRole("button", { name: /Dodaj u zahtev/ })).toBeTruthy();
    expect(within(item).getByRole("textbox")).toBeTruthy();
  });

  it("shows 'Akcija' and the struck-through old price when the old price is higher (FR-015)", () => {
    const item = renderItem(makeProduct({ name: "Lepak za pločice", price: 900, oldPrice: 1100 }));
    expect(item.textContent).toContain("Akcija");
    const oldPrice = item.querySelector("s");
    expect(oldPrice?.textContent).toBe("Stara cena: 1.100 RSD");
  });

  it("shows no 'Akcija' when the old price is not higher (BR-009)", () => {
    const item = renderItem(makeProduct({ price: 900, oldPrice: 900 }));
    expect(item.textContent).not.toContain("Akcija");
    expect(item.querySelector("s")).toBeNull();
  });

  it("replaces the stepper with 'Pozovite za dostupnost' for a flagged product (FR-017)", () => {
    const item = renderItem(makeProduct({ outOfStock: true }));
    expect(item.textContent).toContain("Nema na stanju");
    expect(within(item).queryByRole("button", { name: /Dodaj u zahtev/ })).toBeNull();
    expect(within(item).queryByRole("textbox")).toBeNull();
    const call = within(item).getByRole("link", { name: /Pozovite za dostupnost/ });
    expect(call.getAttribute("href")).toBe("tel:+381110000000");
  });

  it("shows the category placeholder without a photo (FR-014)", () => {
    const item = renderItem(makeProduct({ name: "Bez slike", images: [] }));
    const placeholder = item.querySelector("[role='img']");
    expect(placeholder?.getAttribute("aria-label")).toBe("Bez slike");
    expect(item.querySelector("img")).toBeNull();
  });

  it("starts the field at the quantity step and shows no unit price for m² (FR-016, FR-026)", () => {
    const item = renderItem(
      makeProduct({ unit: "m²", quantityStep: 6, packageQty: 6, packageQtyUnit: "m²", packaging: "pak = 6 m²", price: 1251 }),
    );
    expect((within(item).getByRole("textbox") as HTMLInputElement).value).toBe("6");
    expect(item.textContent).toContain("1.251 RSD / m²");
    expect(item.textContent).not.toMatch(/RSD \/ m².*RSD \/ m²/);
  });
});
