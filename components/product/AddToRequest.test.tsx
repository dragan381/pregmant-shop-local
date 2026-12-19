// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CartProductSnapshot } from "@/lib/cart/types";
import { invalidQuantity } from "@/lib/messages/sr";

const addLine = vi.fn(() => "ok" as const);
const toastFn = vi.fn();
vi.mock("@/context/CartContext", () => ({ useCart: () => ({ addLine }) }));
vi.mock("sonner", () => ({ toast: Object.assign(toastFn, { error: vi.fn() }) }));

const { default: AddToRequest } = await import("./AddToRequest");

const snapshot: CartProductSnapshot = {
  sku: "CEM-001",
  slug: "portland-cement-25-kg",
  name: "Portland cement 25 kg",
  brand: null,
  unit: "kom",
  packaging: "vreća 25 kg",
  price: 850,
  quantityStep: null,
  imageUrl: null,
};

const input = () => screen.getByRole("textbox") as HTMLInputElement;
const addButton = () => screen.getByRole("button", { name: /Dodaj u zahtev/ });

/** A real pointer click: pointer-down, the field's blur (focus moves), then click. */
function pointerClickAdd() {
  fireEvent.pointerDown(addButton());
  fireEvent.blur(input(), { relatedTarget: addButton() });
  fireEvent.click(addButton());
}

beforeEach(() => {
  addLine.mockClear();
  toastFn.mockClear();
  render(<AddToRequest productId="101" snapshot={snapshot} quantityStep={null} />);
});
afterEach(cleanup);

describe("AddToRequest (FR-016, FR-019, BR-008)", () => {
  it("adds the typed quantity and resets the field", () => {
    fireEvent.change(input(), { target: { value: "10" } });
    pointerClickAdd();
    expect(addLine).toHaveBeenCalledWith("101", snapshot, 10);
    expect(toastFn).toHaveBeenCalledWith("Dodato u zahtev", { description: "Portland cement 25 kg — 10 kom" });
    expect(input().value).toBe("1");
  });

  it("adds nothing for rejected text, even though the field blurs before the click", () => {
    fireEvent.change(input(), { target: { value: "1.200" } });
    pointerClickAdd();
    expect(addLine).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toBe(invalidQuantity);
    expect(input().value).toBe("1");
  });

  it("still commits on an ordinary blur (leaving the field)", () => {
    fireEvent.change(input(), { target: { value: "abc" } });
    fireEvent.blur(input());
    expect(screen.getByRole("alert").textContent).toBe(invalidQuantity);
    expect(input().value).toBe("1");
  });

  it("adds when the field was never focused (no blur before the click)", () => {
    fireEvent.pointerDown(addButton());
    fireEvent.click(addButton());
    expect(addLine).toHaveBeenCalledWith("101", snapshot, 1);
  });
});
