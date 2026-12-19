import { describe, expect, it } from "vitest";
import { orderForm as m, tooManyCartLines } from "@/lib/messages/sr";
import {
  EMPTY_ORDER_FORM,
  isHoneypotFilled,
  makeOrderFormSchema,
  makeOrderRequestSchema,
  toFieldErrors,
  toOrderRequest,
  type OrderFormInput,
} from "./schema";

const WITH_PICKUP = { pickupOffered: true };
const WITHOUT_PICKUP = { pickupOffered: false };
const SUBMISSION_ID = "6f1c3c6e-8d0a-4c3e-9b8e-2f5a1d7c9e01";

const validForm: OrderFormInput = {
  ...EMPTY_ORDER_FORM,
  name: "Marko Marković",
  phone: "064 123 4567",
  address: "Industrijska zona bb, Beograd",
};

function formErrors(values: OrderFormInput, settings = WITH_PICKUP): Record<string, string> {
  const result = makeOrderFormSchema(settings).safeParse(values);
  if (result.success) return {};
  return Object.fromEntries(result.error.issues.map((issue) => [issue.path.join("."), issue.message]));
}

function request(overrides: Record<string, unknown> = {}, customer: Record<string, unknown> = {}) {
  return {
    submissionId: SUBMISSION_ID,
    customer: { name: "Marko Marković", phone: "064 123 4567", deliveryMethod: "dostava", address: "Ulica 1", ...customer },
    lines: [
      { productId: "101", quantity: 10 },
      { productId: "501", quantity: 2.5 },
    ],
    website: "",
    ...overrides,
  };
}

describe("order form schema (FR-039 to FR-043, US-006)", () => {
  it("accepts a valid form and normalises the phone", () => {
    const result = makeOrderFormSchema(WITH_PICKUP).parse(validForm);
    expect(result.phone).toBe("+381641234567");
    expect(result.name).toBe("Marko Marković");
  });

  it("treats email and note as optional", () => {
    expect(formErrors({ ...validForm, email: "", note: "" })).toEqual({});
  });

  it("shows a Serbian error next to each missing required field", () => {
    expect(formErrors({ ...EMPTY_ORDER_FORM })).toEqual({
      name: m.nameRequired,
      phone: m.phoneRequired,
      address: m.addressRequired,
    });
  });

  it("rejects an invalid phone and email", () => {
    expect(formErrors({ ...validForm, phone: "123" })).toEqual({ phone: m.phoneInvalid });
    expect(formErrors({ ...validForm, email: "pera@" })).toEqual({ email: m.emailInvalid });
  });

  it("needs no address for pickup, but does when pickup is not offered (FR-040)", () => {
    expect(formErrors({ ...validForm, address: "", deliveryMethod: "preuzimanje" })).toEqual({});
    expect(formErrors({ ...validForm, address: "", deliveryMethod: "preuzimanje" }, WITHOUT_PICKUP)).toEqual({
      address: m.addressRequired,
      deliveryMethod: m.deliveryMethodInvalid,
    });
  });

  it("checks company fields only when ordering as a company (FR-041, BR-013)", () => {
    expect(formErrors({ ...validForm, companyName: "", pib: "12345" })).toEqual({});
    expect(formErrors({ ...validForm, isCompany: true, companyName: "", pib: "12345" })).toEqual({
      companyName: m.companyNameRequired,
      pib: m.pibInvalid,
    });
    // A wrong check digit is only a warning (shown by the form), never an error.
    expect(formErrors({ ...validForm, isCompany: true, companyName: "Firma", pib: "100000009" })).toEqual({});
  });

  it("enforces the NFR-034 lengths", () => {
    expect(formErrors({ ...validForm, name: "a".repeat(100) })).toEqual({});
    expect(formErrors({ ...validForm, name: "a".repeat(101) })).toEqual({ name: m.nameTooLong });
    expect(formErrors({ ...validForm, address: "a".repeat(201) })).toEqual({ address: m.addressTooLong });
    expect(formErrors({ ...validForm, note: "a".repeat(1000) })).toEqual({});
    expect(formErrors({ ...validForm, note: "a".repeat(1001) })).toEqual({ note: m.noteTooLong });
  });

  it("rejects control characters in single-line fields, allows line breaks in the note (NFR-043)", () => {
    expect(formErrors({ ...validForm, name: "Pera\r\nBcc: x@y.rs" })).toEqual({ name: m.controlCharacters });
    expect(formErrors({ ...validForm, address: "Ulica\t1" })).toEqual({ address: m.controlCharacters });
    expect(formErrors({ ...validForm, note: "Prvi red\r\nDrugi red" })).toEqual({});
    expect(formErrors({ ...validForm, note: "Zvono\u0007" })).toEqual({ note: m.controlCharacters });
    expect(formErrors({ ...validForm, email: "a@b.rs\r\nBcc: x@y.rs" }).email).toBeDefined();
  });

  it("rejects C1 controls and bidi overrides that could disguise a name (NFR-043)", () => {
    expect(formErrors({ ...validForm, name: "Pera\u0085Bcc" })).toEqual({ name: m.controlCharacters });
    expect(formErrors({ ...validForm, name: "Firma \u202Eod.o.o" })).toEqual({ name: m.controlCharacters });
    expect(formErrors({ ...validForm, address: "Ulica \u20661\u2069" })).toEqual({ address: m.controlCharacters });
    expect(formErrors({ ...validForm, note: "Red\u202Dnapred" })).toEqual({ note: m.controlCharacters });
    expect(formErrors({ ...validForm, name: "Đorđe Čačić-Šušić" })).toEqual({});
  });
});

describe("order request schema (server, plan §4, NFR-041)", () => {
  const schema = makeOrderRequestSchema(WITH_PICKUP);

  it("accepts a valid request and normalises the phone", () => {
    const parsed = schema.parse(request());
    expect(parsed.customer.phone).toBe("+381641234567");
    expect(parsed.lines).toHaveLength(2);
  });

  it("answers a tampered field type with a Serbian message, never Zod's English default", () => {
    const result = schema.safeParse(request({}, { name: 1 }));
    expect(result.success).toBe(false);
    if (!result.success) expect(toFieldErrors(result.error)).toEqual({ name: m.invalidRequest });
  });

  it("accepts 100 lines and rejects 101 with the line-limit message", () => {
    const lines = (count: number) => Array.from({ length: count }, (_, i) => ({ productId: String(i + 1), quantity: 1 }));
    expect(schema.safeParse(request({ lines: lines(100) })).success).toBe(true);
    const result = schema.safeParse(request({ lines: lines(101) }));
    expect(result.success).toBe(false);
    if (!result.success) expect(toFieldErrors(result.error)).toEqual({ form: tooManyCartLines });
  });

  it("rejects a product listed twice", () => {
    const result = schema.safeParse(request({ lines: [{ productId: "1", quantity: 1 }, { productId: "1", quantity: 2 }] }));
    expect(result.success).toBe(false);
    if (!result.success) expect(toFieldErrors(result.error)).toEqual({ form: m.duplicateProduct });
  });

  it("rejects an empty request, non-numeric ids and BR-008-invalid quantities", () => {
    expect(schema.safeParse(request({ lines: [] })).success).toBe(false);
    expect(schema.safeParse(request({ lines: [{ productId: "1 OR 1=1", quantity: 1 }] })).success).toBe(false);
    for (const quantity of [0, -1, 1.234, 100000, Number.NaN]) {
      expect(schema.safeParse(request({ lines: [{ productId: "1", quantity }] })).success).toBe(false);
    }
  });

  it("never accepts a price from the client: unknown keys are dropped", () => {
    const parsed = schema.parse(request({ lines: [{ productId: "1", quantity: 1, price: 1 }] }));
    expect(parsed.lines[0]).toEqual({ productId: "1", quantity: 1 });
  });

  it("maps customer errors to form fields", () => {
    const result = schema.safeParse(
      request({}, { name: "", phone: "abc", address: "", company: { name: "", pib: "1" } }),
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(toFieldErrors(result.error)).toEqual({
        name: m.nameRequired,
        phone: m.phoneInvalid,
        address: m.addressRequired,
        companyName: m.companyNameRequired,
        pib: m.pibInvalid,
      });
    }
  });

  it("rejects a missing or malformed submission id", () => {
    expect(schema.safeParse(request({ submissionId: "abc" })).success).toBe(false);
    const result = schema.safeParse(request({ submissionId: undefined }));
    expect(result.success).toBe(false);
    if (!result.success) expect(toFieldErrors(result.error)).toEqual({ form: m.invalidRequest });
  });

  it("requires delivery when pickup is not offered", () => {
    const result = makeOrderRequestSchema(WITHOUT_PICKUP).safeParse(request({}, { deliveryMethod: "preuzimanje" }));
    expect(result.success).toBe(false);
  });
});

describe("toOrderRequest", () => {
  const values = makeOrderFormSchema(WITH_PICKUP).parse({
    ...validForm,
    email: "marko@primer.rs",
    isCompany: true,
    companyName: " Firma d.o.o. ",
    pib: "100000008",
  });

  it("builds a request the server schema accepts, with no prices", () => {
    const built = toOrderRequest(values, [{ productId: "101", quantity: 10 }], SUBMISSION_ID, WITH_PICKUP);
    expect(built).toEqual({
      submissionId: SUBMISSION_ID,
      customer: {
        name: "Marko Marković",
        phone: "+381641234567",
        deliveryMethod: "dostava",
        address: "Industrijska zona bb, Beograd",
        email: "marko@primer.rs",
        company: { name: "Firma d.o.o.", pib: "100000008" },
      },
      lines: [{ productId: "101", quantity: 10 }],
      website: "",
    });
    expect(makeOrderRequestSchema(WITH_PICKUP).safeParse(built).success).toBe(true);
  });

  it("drops the address for pickup and the company when not ticked", () => {
    const pickup = makeOrderFormSchema(WITH_PICKUP).parse({ ...validForm, deliveryMethod: "preuzimanje", companyName: "X" });
    const built = toOrderRequest(pickup, [{ productId: "1", quantity: 1 }], SUBMISSION_ID, WITH_PICKUP);
    expect(built.customer).toEqual({ name: "Marko Marković", phone: "+381641234567", deliveryMethod: "preuzimanje" });
  });
});

describe("isHoneypotFilled (FR-044)", () => {
  it("is true only for a non-empty honeypot string", () => {
    expect(isHoneypotFilled({ website: "http://spam.example" })).toBe(true);
    expect(isHoneypotFilled({ website: "" })).toBe(false);
    expect(isHoneypotFilled({ website: "   " })).toBe(false);
    expect(isHoneypotFilled({})).toBe(false);
    expect(isHoneypotFilled(null)).toBe(false);
    expect(isHoneypotFilled("website")).toBe(false);
  });
});
