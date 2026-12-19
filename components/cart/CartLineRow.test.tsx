// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { LineMark } from "@/lib/cart/cartCheck";
import type { CartLine } from "@/lib/cart/types";
import { invalidQuantity, notInTotal } from "@/lib/messages/sr";
import CartLineRow from "./CartLineRow";

afterEach(cleanup);

function line(overrides: Partial<CartLine["product"]> = {}, quantity = 10): CartLine {
  return {
    productId: "101",
    quantity,
    product: {
      sku: "CEM-001",
      slug: "portland-cement-25-kg",
      name: "Portland cement 25 kg",
      brand: null,
      unit: "kom",
      packaging: "vreća 25 kg",
      price: 850,
      quantityStep: null,
      imageUrl: null,
      ...overrides,
    },
  };
}

function renderRow(cartLine: CartLine, mark?: LineMark, lineTotal = 8500) {
  const onQuantityChange = vi.fn();
  const onRemove = vi.fn();
  const view = render(
    <ul>
      <CartLineRow line={cartLine} mark={mark} lineTotal={lineTotal} onQuantityChange={onQuantityChange} onRemove={onRemove} />
    </ul>,
  );
  return { onQuantityChange, onRemove, view };
}

const field = () => screen.getByRole("textbox") as HTMLInputElement;

describe("CartLineRow (FR-034, FR-036, D3)", () => {
  it("shows name, brand, šifra, packaging, unit price and line total, and links to the product", () => {
    renderRow(line({ brand: "Gradex" }));
    expect(screen.getByRole("link", { name: "Portland cement 25 kg" }).getAttribute("href")).toBe("/proizvodi/portland-cement-25-kg");
    const text = screen.getByRole("listitem").textContent ?? "";
    expect(text).toContain("Gradex · ");
    expect(text).toContain("Šifra: CEM-001");
    expect(text).toContain("vreća 25 kg");
    expect(text).toContain("850 RSD / kom");
    expect(text).toContain("8.500 RSD");
  });

  it("changes the quantity with + and − and with typed decimals", () => {
    const { onQuantityChange } = renderRow(line());
    fireEvent.click(screen.getByRole("button", { name: "Povećaj količinu" }));
    expect(onQuantityChange).toHaveBeenLastCalledWith(11);
    fireEvent.change(field(), { target: { value: "2,5" } });
    fireEvent.blur(field());
    expect(onQuantityChange).toHaveBeenLastCalledWith(2.5);
  });

  it("keeps the quantity and shows BR-008 for rejected text", () => {
    const { onQuantityChange } = renderRow(line());
    fireEvent.change(field(), { target: { value: "1.200" } });
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(onQuantityChange).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toBe(invalidQuantity);
    expect(field().value).toBe("10");
  });

  it("steps by the product's step and never removes the line with −", () => {
    const { onQuantityChange } = renderRow(line({ quantityStep: 6, unit: "m²" }, 6));
    expect((screen.getByRole("button", { name: "Smanji količinu" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Povećaj količinu" }));
    expect(onQuantityChange).toHaveBeenLastCalledWith(12);
  });

  it("follows a quantity changed elsewhere", () => {
    const { view } = renderRow(line());
    view.rerender(
      <ul>
        <CartLineRow line={line({}, 15)} mark={undefined} lineTotal={12750} onQuantityChange={vi.fn()} onRemove={vi.fn()} />
      </ul>,
    );
    expect(field().value).toBe("15");
  });

  it("removes through a named button", () => {
    const { onRemove } = renderRow(line({ brand: "Gradex" }));
    fireEvent.click(screen.getByRole("button", { name: "Ukloni Portland cement 25 kg Gradex iz zahteva" }));
    expect(onRemove).toHaveBeenCalledOnce();
  });

  it("names the product and the new price when the price changed (US-005)", () => {
    renderRow(line({ price: 900 }), { status: "priceChanged", previousPrice: 850 }, 9000);
    expect(screen.getByTestId("price-changed").textContent).toBe("Cena proizvoda Portland cement 25 kg je promenjena na 900 RSD.");
    expect(screen.getByRole("textbox")).toBeTruthy();
  });

  it.each([
    ["outOfStock", "Nema na stanju"],
    ["unavailable", "Proizvod više nije dostupan"],
  ] as const)("marks a %s line, hides its stepper and leaves it out of the total", (status, label) => {
    renderRow(line(), { status, previousPrice: null });
    const text = screen.getByRole("listitem").textContent ?? "";
    expect(text).toContain(label);
    expect(text).toContain(notInTotal);
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByRole("button", { name: /^Ukloni/ })).toBeTruthy();
    if (status === "unavailable") expect(screen.queryByRole("link")).toBeNull();
  });
});
