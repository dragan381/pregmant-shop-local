import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { FIXTURE_PRODUCTS, placeholderProducts } from "@/data/placeholder";
import { resetServerEnvCache } from "@/lib/env";
import { orderForm as m } from "@/lib/messages/sr";

vi.mock("server-only", () => ({}));
const { submitOrder } = await import("./orderService");

// A local run: the pre-launch protection is off (fail closed otherwise; its cases are in
// tests/unit/prelaunch-dib.test.ts).
beforeAll(() => {
  vi.stubEnv("APP_ENV", "local");
  vi.stubEnv("IP_HASH_SECRET", "fake-value");
  vi.stubEnv("TRUSTED_IP_HEADER", "x-forwarded-for");
  resetServerEnvCache();
});

afterAll(() => {
  vi.unstubAllEnvs();
  resetServerEnvCache();
});

// The contract of the Phase 5 mock; Phase 10 keeps it (plan §4) and adds storage and the email.
const cement = placeholderProducts.find((p) => p.sku === FIXTURE_PRODUCTS.portlandCement.sku)!;
const flagged = placeholderProducts.find((p) => p.outOfStock)!;

function request(lines: { productId: string; quantity: number }[], overrides: Record<string, unknown> = {}) {
  return {
    submissionId: "6f1c3c6e-8d0a-4c3e-9b8e-2f5a1d7c9e01",
    customer: { name: "Marko Marković", phone: "064 123 4567", deliveryMethod: "dostava", address: "Industrijska zona bb" },
    lines,
    website: "",
    ...overrides,
  };
}

describe("submitOrder (Phase 5 mock, ADR-003)", () => {
  it("prices from the server's data, never the client's", async () => {
    const result = await submitOrder(request([{ productId: cement.id, quantity: 10, price: 1 } as never]));
    expect(result).toMatchObject({ ok: true, number: "TEST-0001", total: 8500 });
    if (result.ok) expect(result.lines[0]).toMatchObject({ productId: cement.id, sku: cement.sku, lineTotal: 8500 });
  });

  it("answers a filled honeypot with a confirmation without a number, before validating (FR-044)", async () => {
    expect(await submitOrder({ website: "http://spam.example" })).toEqual({ ok: true, number: null, lines: [], total: 0 });
  });

  it("maps validation errors to the form fields", async () => {
    const result = await submitOrder(request([{ productId: cement.id, quantity: 1 }], { customer: { name: "", phone: "1", deliveryMethod: "dostava", address: "x" } }));
    expect(result).toEqual({ ok: false, code: "validation", fieldErrors: { name: m.nameRequired, phone: m.phoneInvalid } });
  });

  it("treats input that is not an object as invalid", async () => {
    expect(await submitOrder("nonsense")).toMatchObject({ ok: false, code: "validation" });
    expect(await submitOrder(null)).toMatchObject({ ok: false, code: "validation" });
  });

  it("names flagged and unknown products (FR-126)", async () => {
    const result = await submitOrder(
      request([
        { productId: cement.id, quantity: 1 },
        { productId: flagged.id, quantity: 1 },
        { productId: "199999", quantity: 1 },
      ]),
    );
    expect(result).toEqual({ ok: false, code: "unavailable", productIds: [flagged.id, "199999"] });
  });
});
