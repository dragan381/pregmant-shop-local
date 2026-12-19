// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import type { CartLine } from "@/lib/cart/types";
import { orderForm as m, orderNotSent, removeMarkedProducts } from "@/lib/messages/sr";
import type { SubmitOrderResult } from "@/lib/orders/types";

const submitOrder = vi.fn<(input: unknown) => Promise<SubmitOrderResult>>();
vi.mock("@/services/orderService", () => ({ submitOrder: (input: unknown) => submitOrder(input) }));

const { default: RequestForm } = await import("./RequestForm");

const settings = {
  phone: "+381 11 000 0000",
  paymentText: "Plaćanje pouzećem ili uplatom na račun.",
  deliveryText: "Isporuka i njena cena se dogovaraju telefonom za svaku porudžbinu.",
  pickupOffered: true,
  submitLabel: "Pošalji zahtev za porudžbinu",
  submitNote: "Ovo je neobavezujući zahtev. Kontaktiraćemo vas radi dogovora o ceni, količini i isporuci. Ništa se ne plaća u ovom koraku.",
};

const lines: CartLine[] = [
  {
    productId: "101",
    quantity: 10,
    product: { sku: "CEM-001", slug: "c", name: "Portland cement 25 kg", brand: null, unit: "kom", packaging: null, price: 850, quantityStep: null, imageUrl: null },
  },
];

const OK: SubmitOrderResult = { ok: true, number: "TEST-0001", lines: [], total: 8500 };

let onSuccess: Mock<(result: Extract<SubmitOrderResult, { ok: true }>) => void>;
let onUnavailable: Mock<(productIds: string[]) => void>;

function renderForm(blocked = false) {
  return render(<RequestForm settings={settings} lines={lines} blocked={blocked} onSuccess={onSuccess} onUnavailable={onUnavailable} />);
}

const byLabel = (label: RegExp) => screen.getByLabelText(label) as HTMLInputElement;
const submit = () => screen.getByRole("button", { name: settings.submitLabel });

function fillValid() {
  fireEvent.change(byLabel(/^Ime i prezime/), { target: { value: "Marko Marković" } });
  fireEvent.change(byLabel(/^Telefon/), { target: { value: "064 123 4567" } });
  fireEvent.change(byLabel(/^Adresa dostave/), { target: { value: "Industrijska zona bb, Beograd" } });
}

beforeEach(() => {
  submitOrder.mockReset();
  onSuccess = vi.fn<(result: Extract<SubmitOrderResult, { ok: true }>) => void>();
  onUnavailable = vi.fn<(productIds: string[]) => void>();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("RequestForm (FR-039 to FR-044, FR-055, FR-106, FR-107, FR-130)", () => {
  it("shows the terms, the note directly above the button and the button text", () => {
    renderForm();
    const terms = screen.getByTestId("request-terms").textContent ?? "";
    expect(terms).toContain(settings.paymentText);
    expect(terms).toContain(settings.deliveryText);
    expect(terms).toContain("Cene su sa PDV-om");
    expect(screen.getByRole("link", { name: "Uslovi kupovine" }).getAttribute("href")).toBe("/uslovi-kupovine");
    expect(screen.getByRole("link", { name: "Politika privatnosti" }).getAttribute("href")).toBe("/privatnost");
    const note = screen.getByTestId("submit-note");
    expect(note.textContent).toBe(settings.submitNote);
    expect(note.nextElementSibling).toBe(submit());
  });

  it("shows Serbian errors next to the fields and sends nothing", async () => {
    renderForm();
    fireEvent.click(submit());
    await screen.findByText(m.nameRequired);
    expect(screen.getByText(m.phoneRequired)).toBeTruthy();
    expect(screen.getByText(m.addressRequired)).toBeTruthy();
    expect(byLabel(/^Ime i prezime/).getAttribute("aria-invalid")).toBe("true");
    expect(byLabel(/^Ime i prezime/).getAttribute("aria-describedby")).toBe(screen.getByText(m.nameRequired).id);
    expect(submitOrder).not.toHaveBeenCalled();
  });

  it("sends a normalised request without prices and reports success", async () => {
    submitOrder.mockResolvedValue(OK);
    renderForm();
    fillValid();
    fireEvent.click(submit());
    await waitFor(() => expect(onSuccess).toHaveBeenCalledWith(OK));
    const input = submitOrder.mock.calls[0][0] as Record<string, unknown>;
    expect(input).toMatchObject({
      customer: { name: "Marko Marković", phone: "+381641234567", deliveryMethod: "dostava", address: "Industrijska zona bb, Beograd" },
      lines: [{ productId: "101", quantity: 10 }],
      website: "",
    });
    expect(JSON.stringify(input)).not.toContain("850");
  });

  it("hides the address for pickup and shows company fields when ticked", async () => {
    renderForm();
    fireEvent.click(screen.getByLabelText("Preuzimanje u radnji"));
    await waitFor(() => expect(screen.queryByLabelText(/^Adresa dostave/)).toBeNull());
    fireEvent.click(screen.getByLabelText("Poručujem kao firmu"));
    fireEvent.change(await screen.findByLabelText(/^PIB/), { target: { value: "12345" } });
    fireEvent.click(submit());
    expect(await screen.findByText(m.pibInvalid)).toBeTruthy();
    expect(screen.getByText(m.companyNameRequired)).toBeTruthy();
  });

  it("warns about a PIB check digit without blocking", async () => {
    submitOrder.mockResolvedValue(OK);
    renderForm();
    fillValid();
    fireEvent.click(screen.getByLabelText("Poručujem kao firmu"));
    fireEvent.change(await screen.findByLabelText(/^Naziv firme/), { target: { value: "Firma" } });
    fireEvent.change(screen.getByLabelText(/^PIB/), { target: { value: "100000009" } });
    expect((await screen.findByTestId("pib-warning")).textContent).toBe(m.pibChecksumWarning);
    fireEvent.click(submit());
    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
  });

  it("keeps the data and shows the FR-107 message with a call link when sending fails", async () => {
    submitOrder.mockRejectedValue(new Error("network"));
    renderForm();
    fillValid();
    fireEvent.click(submit());
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain(orderNotSent);
    expect(alert.querySelector("a")?.getAttribute("href")).toBe("tel:+381110000000");
    expect(byLabel(/^Ime i prezime/).value).toBe("Marko Marković");
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("reuses the submission id for a retry of unchanged data and changes it after an edit", async () => {
    submitOrder.mockResolvedValue({ ok: false, code: "server_error" });
    renderForm();
    fillValid();
    fireEvent.click(submit());
    await screen.findByRole("alert");
    fireEvent.click(submit());
    await waitFor(() => expect(submitOrder).toHaveBeenCalledTimes(2));
    fireEvent.change(byLabel(/^Ime i prezime/), { target: { value: "Marko M." } });
    fireEvent.click(submit());
    await waitFor(() => expect(submitOrder).toHaveBeenCalledTimes(3));
    const id = (call: number) => (submitOrder.mock.calls[call][0] as { submissionId: string }).submissionId;
    expect(id(1)).toBe(id(0));
    expect(id(2)).not.toBe(id(0));
  });

  it("sends once however often the button is pressed while sending (FR-108)", async () => {
    let resolve: (result: SubmitOrderResult) => void = () => {};
    submitOrder.mockReturnValue(new Promise((r) => (resolve = r)));
    renderForm();
    fillValid();
    fireEvent.click(submit());
    await waitFor(() => expect(submitOrder).toHaveBeenCalledOnce());
    fireEvent.click(screen.getByRole("button", { name: "Šalje se…" }));
    fireEvent.submit(screen.getByRole("button", { name: "Šalje se…" }).closest("form")!);
    await act(async () => resolve(OK));
    expect(submitOrder).toHaveBeenCalledOnce();
    expect(onSuccess).toHaveBeenCalledOnce();
  });

  it("shows server field errors next to the fields", async () => {
    submitOrder.mockResolvedValue({ ok: false, code: "validation", fieldErrors: { phone: m.phoneInvalid } });
    renderForm();
    fillValid();
    fireEvent.click(submit());
    expect(await screen.findByText(m.phoneInvalid)).toBeTruthy();
  });

  it("passes the products the server found unavailable to the cart (FR-126)", async () => {
    submitOrder.mockResolvedValue({ ok: false, code: "unavailable", productIds: ["101"] });
    renderForm();
    fillValid();
    fireEvent.click(submit());
    await screen.findByRole("alert");
    expect(onUnavailable).toHaveBeenCalledExactlyOnceWith(["101"]);
  });

  it("shows FR-107 and frees the button when building the request itself fails", async () => {
    vi.spyOn(crypto, "randomUUID").mockImplementation(() => {
      throw new TypeError("crypto.randomUUID is not a function");
    });
    renderForm();
    fillValid();
    fireEvent.click(submit());
    expect((await screen.findByRole("alert")).textContent).toContain(orderNotSent);
    expect(submit().getAttribute("aria-disabled")).toBeNull();
    expect(submitOrder).not.toHaveBeenCalled();
  });

  it("keeps the submission id when the cart is refreshed with the same content", async () => {
    submitOrder.mockResolvedValue({ ok: false, code: "server_error" });
    const view = renderForm();
    fillValid();
    fireEvent.click(submit());
    await screen.findByRole("alert");
    // A cart check returns a new array with the same lines (F30 / FR-108).
    view.rerender(
      <RequestForm settings={settings} lines={lines.map((line) => ({ ...line }))} blocked={false} onSuccess={onSuccess} onUnavailable={onUnavailable} />,
    );
    fireEvent.click(submit());
    await waitFor(() => expect(submitOrder).toHaveBeenCalledTimes(2));
    const id = (call: number) => (submitOrder.mock.calls[call][0] as { submissionId: string }).submissionId;
    expect(id(1)).toBe(id(0));
  });

  it("marks required fields and links the PIB warning to the input", async () => {
    renderForm();
    for (const label of [/^Ime i prezime/, /^Telefon/, /^Adresa dostave/]) expect(byLabel(label).getAttribute("aria-required")).toBe("true");
    expect(byLabel(/^Email/).getAttribute("aria-required")).toBeNull();
    fireEvent.click(screen.getByLabelText("Poručujem kao firmu"));
    const pib = (await screen.findByLabelText(/^PIB/)) as HTMLInputElement;
    fireEvent.change(pib, { target: { value: "100000009" } });
    const warning = await screen.findByText(m.pibChecksumWarning);
    expect(pib.getAttribute("aria-describedby")?.split(" ")).toContain(warning.id);
    expect(warning.getAttribute("aria-live")).toBe("polite");
  });

  it("is disabled with the FR-130 note while marked lines remain", () => {
    renderForm(true);
    expect(screen.getByTestId("blocked-note").textContent).toBe(removeMarkedProducts);
    expect((submit() as HTMLButtonElement).disabled).toBe(true);
    expect(submit().getAttribute("aria-describedby")).toBe(screen.getByTestId("blocked-note").id);
  });

  it("passes a filled honeypot to the server untouched (FR-044)", async () => {
    submitOrder.mockResolvedValue({ ok: true, number: null, lines: [], total: 0 });
    const { container } = renderForm();
    fillValid();
    const honeypot = container.querySelector<HTMLInputElement>('input[name="website"]')!;
    expect(honeypot.tabIndex).toBe(-1);
    expect(honeypot.closest('[aria-hidden="true"]')).not.toBeNull();
    fireEvent.change(honeypot, { target: { value: "spam" } });
    fireEvent.click(submit());
    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(submitOrder.mock.calls[0][0]).toMatchObject({ website: "spam" });
  });
});
