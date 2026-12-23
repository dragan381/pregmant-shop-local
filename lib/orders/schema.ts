import { z } from "../zod";
import { isValidQuantity } from "@/lib/catalog/format";
import { orderForm as m, tooManyCartLines } from "@/lib/messages/sr";
import { ORDER_LIMITS } from "./limits";
import { normalisePhone } from "./phone";
import { isPibFormat } from "./pib";

/**
 * The order rules, shared by the form (client) and `submitOrder` (server), so both validate the
 * same way (FR-042). Two shapes use the same field rules: `makeOrderFormSchema` for the flat form
 * values React Hook Form holds, `makeOrderRequestSchema` for what the Server Action receives
 * (plan §4). Neither carries a price: the server always prices from its own data.
 */

export const DELIVERY_METHODS = ["dostava", "preuzimanje"] as const;
export type DeliveryMethod = (typeof DELIVERY_METHODS)[number];

/** Settings that change the rules: without pickup every order needs an address (FR-040). */
export interface OrderRuleSettings {
  pickupOffered: boolean;
}

// C0 and C1 controls and DEL: CR/LF in a name could later inject email headers (NFR-043, ADR-008).
// Bidi overrides and isolates are refused too: they can make a name read differently in the admin.
const CONTROL_CHARACTERS = /[\u0000-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/;
// The note may span lines, so only "\n" is allowed there ("\r\n" is folded to "\n" first).
const CONTROL_CHARACTERS_EXCEPT_NEWLINE = /[\u0000-\u0009\u000B-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/;

function singleLine(max: number, tooLong: string) {
  return z
    .string()
    .trim()
    .max(max, { error: tooLong })
    .refine((value) => !CONTROL_CHARACTERS.test(value), { error: m.controlCharacters });
}

const nameField = singleLine(ORDER_LIMITS.nameMax, m.nameTooLong).min(1, { error: m.nameRequired });

const phoneField = z
  .string()
  .trim()
  .min(1, { error: m.phoneRequired })
  .max(40, { error: m.phoneInvalid })
  .refine((value) => !CONTROL_CHARACTERS.test(value), { error: m.controlCharacters })
  // A refine, not an issue raised in the transform: that would abort the object-level checks, so
  // a missing address would only be reported after the phone was fixed.
  .refine((value) => value === "" || normalisePhone(value) !== null, { error: m.phoneInvalid })
  .transform((value) => normalisePhone(value) ?? value);

const addressField = singleLine(ORDER_LIMITS.addressMax, m.addressTooLong);

const emailField = z
  .string()
  .trim()
  .max(ORDER_LIMITS.emailMax, { error: m.emailTooLong })
  .refine((value) => value === "" || z.email().safeParse(value).success, { error: m.emailInvalid });

const noteField = z
  .string()
  .transform((value) => value.replace(/\r\n?/g, "\n").trim())
  .pipe(
    z
      .string()
      .max(ORDER_LIMITS.noteMax, { error: m.noteTooLong })
      .refine((value) => !CONTROL_CHARACTERS_EXCEPT_NEWLINE.test(value), { error: m.controlCharacters }),
  );

const companyNameField = singleLine(ORDER_LIMITS.companyNameMax, m.companyNameTooLong);

const pibField = z.string().trim().refine(isPibFormat, { error: m.pibInvalid });

const deliveryMethodField = z.enum(DELIVERY_METHODS, { error: m.deliveryMethodInvalid });

function needsAddress(method: DeliveryMethod, settings: OrderRuleSettings): boolean {
  return method === "dostava" || !settings.pickupOffered;
}

// ---------------------------------------------------------------- form (client)

/** Field names of the form; server field errors use the same keys. */
export type OrderFormField =
  | "name"
  | "phone"
  | "deliveryMethod"
  | "address"
  | "email"
  | "note"
  | "companyName"
  | "pib";

export function makeOrderFormSchema(settings: OrderRuleSettings) {
  return z
    .object({
      name: nameField,
      phone: phoneField,
      deliveryMethod: deliveryMethodField,
      address: addressField,
      email: emailField,
      note: noteField,
      isCompany: z.boolean(),
      // Checked only when "Poručujem kao firmu" is ticked (FR-041).
      companyName: z.string(),
      pib: z.string(),
      [ORDER_LIMITS.honeypotField]: z.string(),
    })
    .superRefine((values, ctx) => {
      if (needsAddress(values.deliveryMethod, settings) && values.address === "") {
        ctx.addIssue({ code: "custom", path: ["address"], message: m.addressRequired });
      }
      if (!settings.pickupOffered && values.deliveryMethod !== "dostava") {
        ctx.addIssue({ code: "custom", path: ["deliveryMethod"], message: m.deliveryMethodInvalid });
      }
      if (!values.isCompany) return;
      const company = companyNameField.min(1, { error: m.companyNameRequired }).safeParse(values.companyName);
      if (!company.success) {
        ctx.addIssue({ code: "custom", path: ["companyName"], message: company.error.issues[0].message });
      }
      if (!pibField.safeParse(values.pib).success) {
        ctx.addIssue({ code: "custom", path: ["pib"], message: m.pibInvalid });
      }
    });
}

export type OrderFormSchema = ReturnType<typeof makeOrderFormSchema>;
export type OrderFormInput = z.input<OrderFormSchema>;
export type OrderFormValues = z.output<OrderFormSchema>;

export const EMPTY_ORDER_FORM: OrderFormInput = {
  name: "",
  phone: "",
  deliveryMethod: "dostava",
  address: "",
  email: "",
  note: "",
  isCompany: false,
  companyName: "",
  pib: "",
  [ORDER_LIMITS.honeypotField]: "",
};

// ---------------------------------------------------------------- request (Server Action)

const productIdField = z.string().regex(/^\d{1,20}$/);

const requestLinesField = z
  .array(
    z.object({
      productId: productIdField,
      quantity: z.number().refine(isValidQuantity),
    }),
  )
  .min(1, { error: m.noLines })
  .max(ORDER_LIMITS.maxLines, { error: tooManyCartLines })
  .superRefine((lines, ctx) => {
    const seen = new Set<string>();
    for (const line of lines) {
      if (seen.has(line.productId)) {
        ctx.addIssue({ code: "custom", message: m.duplicateProduct });
        return;
      }
      seen.add(line.productId);
    }
  });

export function makeOrderRequestSchema(settings: OrderRuleSettings) {
  return z.object({
    submissionId: z.uuid(),
    customer: z
      .object({
        name: nameField,
        phone: phoneField,
        deliveryMethod: deliveryMethodField,
        address: addressField.optional(),
        email: emailField.optional(),
        note: noteField.optional(),
        company: z
          .object({
            name: companyNameField.min(1, { error: m.companyNameRequired }),
            pib: pibField,
          })
          .optional(),
      })
      .superRefine((customer, ctx) => {
        if (needsAddress(customer.deliveryMethod, settings) && (customer.address ?? "") === "") {
          ctx.addIssue({ code: "custom", path: ["address"], message: m.addressRequired });
        }
        if (!settings.pickupOffered && customer.deliveryMethod !== "dostava") {
          ctx.addIssue({ code: "custom", path: ["deliveryMethod"], message: m.deliveryMethodInvalid });
        }
      }),
    lines: requestLinesField,
    [ORDER_LIMITS.honeypotField]: z.string().max(1000),
  });
}

export type OrderRequestInput = z.input<ReturnType<typeof makeOrderRequestSchema>>;
export type OrderRequest = z.output<ReturnType<typeof makeOrderRequestSchema>>;

/** Builds the Server Action input from validated form values and the cart (never a price). */
export function toOrderRequest(
  values: OrderFormValues,
  lines: readonly { productId: string; quantity: number }[],
  submissionId: string,
  settings: OrderRuleSettings,
): OrderRequestInput {
  const pickup = settings.pickupOffered && values.deliveryMethod === "preuzimanje";
  return {
    submissionId,
    customer: {
      name: values.name,
      phone: values.phone,
      deliveryMethod: settings.pickupOffered ? values.deliveryMethod : "dostava",
      ...(values.address !== "" && !pickup ? { address: values.address } : {}),
      ...(values.email !== "" ? { email: values.email } : {}),
      ...(values.note !== "" ? { note: values.note } : {}),
      ...(values.isCompany ? { company: { name: values.companyName.trim(), pib: values.pib.trim() } } : {}),
    },
    lines: lines.map(({ productId, quantity }) => ({ productId, quantity })),
    [ORDER_LIMITS.honeypotField]: values[ORDER_LIMITS.honeypotField],
  };
}

/** FR-044: a filled honeypot is checked before anything else, on the raw input. */
export function isHoneypotFilled(input: unknown): boolean {
  if (typeof input !== "object" || input === null) return false;
  const value = (input as Record<string, unknown>)[ORDER_LIMITS.honeypotField];
  return typeof value === "string" && value.trim() !== "";
}

const REQUEST_PATH_TO_FIELD: Record<string, OrderFormField> = {
  "customer.name": "name",
  "customer.phone": "phone",
  "customer.deliveryMethod": "deliveryMethod",
  "customer.address": "address",
  "customer.email": "email",
  "customer.note": "note",
  "customer.company.name": "companyName",
  "customer.company.pib": "pib",
};

export type OrderFieldErrors = Partial<Record<OrderFormField | "form", string>>;

/**
 * Server validation errors keyed by form field, so the form shows them next to each field
 * (FR-042). Errors outside the customer fields (lines, submission id) go to `form`.
 */
export function toFieldErrors(error: z.ZodError): OrderFieldErrors {
  const result: OrderFieldErrors = {};
  for (const issue of error.issues) {
    const field = REQUEST_PATH_TO_FIELD[issue.path.join(".")];
    const key = field ?? "form";
    if (result[key] !== undefined) continue;
    result[key] = field ? fieldMessage(issue) : formMessage(issue);
  }
  return result;
}

const FIELD_MESSAGES: ReadonlySet<string> = new Set(Object.values(m));

// Only our Serbian messages reach the form; a tampered request (e.g. a number as the name) gets
// Zod's English default, which is replaced.
function fieldMessage(issue: z.core.$ZodIssue): string {
  return FIELD_MESSAGES.has(issue.message) ? issue.message : m.invalidRequest;
}

function formMessage(issue: z.core.$ZodIssue): string {
  const known: readonly string[] = [m.duplicateProduct, m.noLines, tooManyCartLines];
  if (issue.path[0] === "lines" && known.includes(issue.message)) return issue.message;
  return m.invalidRequest;
}
