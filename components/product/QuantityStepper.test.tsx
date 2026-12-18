// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useEffect } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { useQuantityField, type QuantityField } from "@/hooks/use-quantity-field";
import { invalidQuantity } from "@/lib/messages/sr";
import QuantityStepper from "./QuantityStepper";

let lastField: QuantityField | null = null;

function Harness({ step }: { step: number | null }) {
  const field = useQuantityField(step);
  // Expose the latest field state to the assertions after every render.
  useEffect(() => {
    lastField = field;
  });
  return <QuantityStepper field={field} unit="kom" label="Portland cement 25 kg" />;
}

const input = () => screen.getByRole("textbox", { name: "Količina (kom): Portland cement 25 kg" }) as HTMLInputElement;
const plus = () => screen.getByRole("button", { name: "Povećaj količinu" }) as HTMLButtonElement;
const minus = () => screen.getByRole("button", { name: "Smanji količinu" }) as HTMLButtonElement;

function type(text: string) {
  fireEvent.change(input(), { target: { value: text } });
  fireEvent.blur(input());
}

afterEach(() => {
  cleanup();
  lastField = null;
});

describe("QuantityStepper (FR-016, BR-008)", () => {
  it("starts at 1 with − disabled when the product has no step", () => {
    render(<Harness step={null} />);
    expect(input().value).toBe("1");
    expect(minus().disabled).toBe(true);
    expect(plus().disabled).toBe(false);
  });

  it("starts at the step when it is greater than 1 and moves by the step", () => {
    render(<Harness step={6} />);
    expect(input().value).toBe("6");
    fireEvent.click(plus());
    expect(input().value).toBe("12");
    expect(minus().disabled).toBe(false);
    fireEvent.click(minus());
    expect(input().value).toBe("6");
    expect(minus().disabled).toBe(true);
  });

  it("accepts a typed decimal with a comma or a point, below the step and not a multiple of it", () => {
    render(<Harness step={6} />);
    type("2,5");
    expect(input().value).toBe("2,5");
    expect(lastField?.value).toBe(2.5);
    type("4.75");
    expect(input().value).toBe("4,75");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it.each(["0", "", "-1", "abc", "1.200", "100000"])("rejects %j, keeps the previous value and shows the message", (text) => {
    render(<Harness step={null} />);
    type("3");
    type(text);
    expect(input().value).toBe("3");
    expect(lastField?.value).toBe(3);
    expect(screen.getByRole("alert").textContent).toBe(invalidQuantity);
    expect(input().getAttribute("aria-invalid")).toBe("true");
  });

  it("clears the message when a button is used", () => {
    render(<Harness step={null} />);
    type("abc");
    expect(screen.getByRole("alert")).toBeTruthy();
    fireEvent.click(plus());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(input().value).toBe("2");
  });

  it("starts + from valid typed text even before the field loses focus", () => {
    render(<Harness step={null} />);
    fireEvent.change(input(), { target: { value: "7" } });
    fireEvent.click(plus());
    expect(input().value).toBe("8");
  });

  it("enables − from typed text that is not yet committed", () => {
    render(<Harness step={null} />);
    expect(minus().disabled).toBe(true);
    fireEvent.change(input(), { target: { value: "10" } });
    expect(minus().disabled).toBe(false);
  });

  it("commits on Enter and reports the quantity to the caller", () => {
    render(<Harness step={null} />);
    fireEvent.change(input(), { target: { value: "10" } });
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(lastField?.value).toBe(10);
    let committed: number | null = null;
    act(() => {
      committed = lastField!.commit();
    });
    expect(committed).toBe(10);
  });
});
