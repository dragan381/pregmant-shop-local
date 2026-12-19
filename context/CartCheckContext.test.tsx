// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { saveCart } from "@/lib/cart/cartStorage";
import type { CartLine, CurrentProduct } from "@/lib/cart/types";
import { CartProvider, useCart } from "./CartContext";
import { CartCheckProvider, useCartCheck } from "./CartCheckContext";

const snapshot = (id: string, price: number) => ({
  sku: `SKU-${id}`,
  slug: `p-${id}`,
  name: `Proizvod ${id}`,
  brand: null,
  unit: "kom" as const,
  packaging: null,
  price,
  quantityStep: null,
  imageUrl: null,
});
const line = (id: string, price: number, quantity = 1): CartLine => ({ productId: id, quantity, product: snapshot(id, price) });
const current = (id: string, price: number, outOfStock = false): CurrentProduct => {
  const { sku, slug, name, brand, unit, packaging, quantityStep } = snapshot(id, price);
  return { id, sku, slug, name, brand, unit, packaging, price, quantityStep, outOfStock };
};

/** A fetch whose answers the test hands out one by one, in any order. */
function controlledFetch() {
  const calls: { url: string; answer: (status: number, body?: unknown) => void }[] = [];
  const fetchMock = vi.fn((url: string) => {
    return new Promise<Response>((resolve) => {
      calls.push({ url, answer: (status, body) => resolve(new Response(JSON.stringify(body ?? {}), { status })) });
    });
  });
  vi.stubGlobal("fetch", fetchMock);
  return { calls, fetchMock };
}

type Api = ReturnType<typeof useCartCheck> & ReturnType<typeof useCart>;
let api: Api;
function Probe({ expose }: { expose: (value: Api) => void }) {
  const check = useCartCheck(true);
  const cart = useCart();
  expose({ ...cart, ...check });
  return (
    <p data-testid="probe">
      {`${check.status}|${check.total}|${check.hasBlockingMarks}|${[...check.marks].map(([id, mark]) => `${id}:${mark.status}`).join(",")}`}
    </p>
  );
}

function renderWith(lines: CartLine[]) {
  saveCart(window.localStorage, lines, Date.now());
  return render(
    <CartProvider>
      <CartCheckProvider>
        <Probe expose={(value) => (api = value)} />
      </CartCheckProvider>
    </CartProvider>,
  );
}
const probe = () => screen.getByTestId("probe").textContent;
const answer = async (call: { answer: (status: number, body?: unknown) => void }, status: number, body?: unknown) => {
  await act(async () => call.answer(status, body));
};

beforeEach(() => window.localStorage.clear());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("CartCheckProvider (FR-036, D7, FR-126)", () => {
  it("checks the stored lines on the first load", async () => {
    const { calls } = controlledFetch();
    renderWith([line("1", 100, 2)]);
    await waitFor(() => expect(calls).toHaveLength(1));
    expect(calls[0].url).toContain("ids=1");
    await answer(calls[0], 200, [current("1", 120)]);
    expect(probe()).toBe("done|240|false|1:priceChanged");
  });

  it("a failed check shows the error state and keeps the stored prices without blocking (D7)", async () => {
    const { calls } = controlledFetch();
    renderWith([line("1", 100, 2)]);
    await waitFor(() => expect(calls).toHaveLength(1));
    await answer(calls[0], 500);
    expect(probe()).toBe("error|200|false|");
  });

  it("keeps the error when a later, smaller check succeeds first", async () => {
    const { calls } = controlledFetch();
    renderWith([line("1", 100), line("2", 50)]);
    await waitFor(() => expect(calls).toHaveLength(1));
    act(() => api.check(["2"]));
    await waitFor(() => expect(calls).toHaveLength(2));
    await answer(calls[1], 200, [current("2", 50)]);
    expect(probe()).toMatch(/^checking\|/);
    await answer(calls[0], 500);
    expect(probe()).toMatch(/^error\|/);
  });

  it("checks a line added later once", async () => {
    const { calls } = controlledFetch();
    renderWith([line("1", 100)]);
    await waitFor(() => expect(calls).toHaveLength(1));
    await answer(calls[0], 200, [current("1", 100)]);
    act(() => void api.addLine("2", snapshot("2", 50), 1));
    await waitFor(() => expect(calls).toHaveLength(2));
    expect(calls[1].url).toContain("ids=2");
    await answer(calls[1], 200, [current("2", 50)]);
    expect(calls).toHaveLength(2);
    expect(probe()).toBe("done|150|false|");
  });

  it("does not bring back a line removed while its check was running", async () => {
    const { calls } = controlledFetch();
    renderWith([line("1", 100), line("2", 50)]);
    await waitFor(() => expect(calls).toHaveLength(1));
    act(() => api.removeItem("2"));
    await answer(calls[0], 200, [current("1", 100), current("2", 60, true)]);
    expect(api.lines.map((l) => l.productId)).toEqual(["1"]);
    expect(probe()).toBe("done|100|false|");
  });

  it("marks lines the server refused at once, even when the check then fails (FR-126)", async () => {
    const { calls } = controlledFetch();
    renderWith([line("1", 100), line("2", 50)]);
    await waitFor(() => expect(calls).toHaveLength(1));
    await answer(calls[0], 200, [current("1", 100), current("2", 50)]);
    act(() => api.markUnavailable(["2"]));
    expect(probe()).toBe("checking|100|true|2:unavailable");
    await waitFor(() => expect(calls).toHaveLength(2));
    await answer(calls[1], 500);
    expect(probe()).toBe("error|100|true|2:unavailable");
  });

  it("refines a refused line to 'Nema na stanju' when the check answers", async () => {
    const { calls } = controlledFetch();
    renderWith([line("1", 100), line("2", 50)]);
    await waitFor(() => expect(calls).toHaveLength(1));
    await answer(calls[0], 200, [current("1", 100), current("2", 50)]);
    act(() => api.markUnavailable(["2"]));
    await waitFor(() => expect(calls).toHaveLength(2));
    await answer(calls[1], 200, [current("2", 50, true)]);
    expect(probe()).toBe("done|100|true|2:outOfStock");
  });
});
